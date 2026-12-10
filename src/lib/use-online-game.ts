"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DataConnection, Peer as PeerInstance } from "peerjs";
import {
  ONLINE_PROTOCOL_VERSION,
  makeRoomCode,
  parseOnlineMessage,
  roomPeerId,
  type OnlineMessage,
} from "./online";

export type OnlinePhase =
  | "idle"
  | "connecting"
  | "waiting"
  | "connected"
  | "closed"
  | "error";

interface UseOnlineGameOptions {
  onMessage: (message: OnlineMessage) => void;
}

const CONNECT_TIMEOUT = 14_000;
const HEARTBEAT_INTERVAL = 5_000;
const MAX_HOST_ATTEMPTS = 4;

function peerErrorMessage(type: string): string {
  switch (type) {
    case "peer-unavailable":
      return "No open room with that code. Check the five letters and try again.";
    case "network":
    case "server-error":
    case "socket-error":
    case "socket-closed":
      return "Can't reach the matchmaking relay. Check your connection and try again.";
    case "browser-incompatible":
      return "This browser can't do direct peer-to-peer play. Try Chrome, Edge, Firefox or Safari.";
    default:
      return "The table dropped. Try opening a new room.";
  }
}

export function useOnlineGame({ onMessage }: UseOnlineGameOptions) {
  const [phase, setPhase] = useState<OnlinePhase>("idle");
  const [isHost, setIsHost] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [remoteName, setRemoteName] = useState<string | null>(null);
  const [ping, setPing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onMessageRef = useRef(onMessage);
  const nameRef = useRef("Guest");
  const peerRef = useRef<PeerInstance | null>(null);
  const connectionRef = useRef<DataConnection | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const connectTimeoutRef = useRef<number | null>(null);
  const intentionalRef = useRef(false);
  const phaseRef = useRef<OnlinePhase>("idle");
  const mountedRef = useRef(true);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const setPhaseSafe = useCallback((next: OnlinePhase) => {
    phaseRef.current = next;
    if (mountedRef.current) setPhase(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (heartbeatRef.current !== null) {
      window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    if (connectTimeoutRef.current !== null) {
      window.clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, []);

  const teardown = useCallback(
    (announce: boolean) => {
      clearTimers();
      const connection = connectionRef.current;
      connectionRef.current = null;
      if (connection) {
        try {
          if (announce && connection.open) {
            connection.send({ t: "leave", v: ONLINE_PROTOCOL_VERSION });
          }
        } catch {
          // A dead channel has nothing to say.
        }
        try {
          connection.close();
        } catch {
          // Already closed.
        }
      }

      const peer = peerRef.current;
      peerRef.current = null;
      if (peer) {
        try {
          peer.destroy();
        } catch {
          // Already destroyed.
        }
      }
    },
    [clearTimers],
  );

  const fail = useCallback(
    (message: string) => {
      teardown(false);
      setError(message);
      setPhaseSafe("error");
    },
    [setPhaseSafe, teardown],
  );

  const startHeartbeat = useCallback(() => {
    if (heartbeatRef.current !== null) {
      window.clearInterval(heartbeatRef.current);
    }
    heartbeatRef.current = window.setInterval(() => {
      const connection = connectionRef.current;
      if (connection?.open) {
        try {
          connection.send({
            t: "ping",
            v: ONLINE_PROTOCOL_VERSION,
            at: Date.now(),
          });
        } catch {
          // The close handler will clean up.
        }
      }
    }, HEARTBEAT_INTERVAL);
  }, []);

  const handleData = useCallback(
    (raw: unknown) => {
      const message = parseOnlineMessage(raw);
      if (!message) return;

      if (message.t === "hello") {
        setRemoteName(message.name);
        onMessageRef.current(message);
        return;
      } else if (message.t === "ping") {
        const connection = connectionRef.current;
        if (connection?.open) {
          connection.send({
            t: "pong",
            v: ONLINE_PROTOCOL_VERSION,
            at: message.at,
          });
        }
        return;
      } else if (message.t === "pong") {
        setPing(Math.max(0, Date.now() - message.at));
        return;
      } else if (message.t === "leave") {
        if (phaseRef.current !== "idle") {
          teardown(false);
          setError("The other player left the table.");
          setPhaseSafe("closed");
        }
        return;
      }

      onMessageRef.current(message);
    },
    [setPhaseSafe, teardown],
  );

  const handleConnectionClosed = useCallback(() => {
    if (intentionalRef.current) return;
    if (phaseRef.current === "closed" || phaseRef.current === "error") return;
    teardown(false);
    setError("The connection closed. The other player may have left.");
    setPhaseSafe("closed");
  }, [setPhaseSafe, teardown]);

  const attachConnection = useCallback(
    (connection: DataConnection) => {
      if (connectionRef.current && connectionRef.current !== connection) {
        connection.close();
        return;
      }

      connectionRef.current = connection;

      const markOpen = () => {
        if (connectionRef.current !== connection) return;
        if (connectTimeoutRef.current !== null) {
          window.clearTimeout(connectTimeoutRef.current);
          connectTimeoutRef.current = null;
        }
        setPhaseSafe("connected");
        if (connection.open) {
          connection.send({
            t: "hello",
            v: ONLINE_PROTOCOL_VERSION,
            name: nameRef.current,
          });
        }
        startHeartbeat();
      };

      if (connection.open) markOpen();
      else connection.on("open", markOpen);

      connection.on("data", handleData);
      connection.on("close", handleConnectionClosed);
      connection.on("error", handleConnectionClosed);
    },
    [handleConnectionClosed, handleData, setPhaseSafe, startHeartbeat],
  );

  const hostRoom = useCallback(
    async (name: string) => {
      nameRef.current = name;
      intentionalRef.current = false;
      setError(null);
      setRemoteName(null);
      setPing(null);
      setIsHost(true);
      setPhaseSafe("connecting");

      let PeerConstructor: typeof import("peerjs").Peer;
      try {
        ({ Peer: PeerConstructor } = await import("peerjs"));
      } catch {
        fail("Couldn't load the peer-to-peer module. Refresh and try again.");
        return;
      }

      const openAttempt = (attempt: number) => {
        if (!mountedRef.current) return;
        if (attempt >= MAX_HOST_ATTEMPTS) {
          fail("Couldn't reserve a room code. Try again in a moment.");
          return;
        }

        const code = makeRoomCode();
        setRoomCode(code);

        const peer = new PeerConstructor(roomPeerId(code), { debug: 0 });
        peerRef.current = peer;

        peer.on("open", () => {
          if (peerRef.current !== peer) return;
          setPhaseSafe("waiting");
        });

        peer.on("connection", (connection) => {
          if (peerRef.current !== peer) {
            connection.close();
            return;
          }
          attachConnection(connection);
        });

        peer.on("error", (peerError) => {
          if (peerRef.current !== peer) return;
          if (peerError.type === "unavailable-id") {
            peer.destroy();
            peerRef.current = null;
            openAttempt(attempt + 1);
            return;
          }
          fail(peerErrorMessage(peerError.type));
        });
      };

      openAttempt(0);
    },
    [attachConnection, fail, setPhaseSafe],
  );

  const joinRoom = useCallback(
    async (code: string, name: string) => {
      nameRef.current = name;
      intentionalRef.current = false;
      setError(null);
      setRemoteName(null);
      setPing(null);
      setIsHost(false);
      setRoomCode(code);
      setPhaseSafe("connecting");

      let PeerConstructor: typeof import("peerjs").Peer;
      try {
        ({ Peer: PeerConstructor } = await import("peerjs"));
      } catch {
        fail("Couldn't load the peer-to-peer module. Refresh and try again.");
        return;
      }

      const peer = new PeerConstructor({ debug: 0 });
      peerRef.current = peer;

      connectTimeoutRef.current = window.setTimeout(() => {
        if (phaseRef.current === "connected") return;
        fail("The room didn't answer. Check the code, or ask the host to reopen it.");
      }, CONNECT_TIMEOUT);

      peer.on("open", () => {
        if (peerRef.current !== peer) return;
        const connection = peer.connect(roomPeerId(code), { reliable: true });
        attachConnection(connection);
      });

      peer.on("error", (peerError) => {
        if (peerRef.current !== peer) return;
        fail(peerErrorMessage(peerError.type));
      });
    },
    [attachConnection, fail, setPhaseSafe],
  );

  const send = useCallback((message: OnlineMessage): boolean => {
    const connection = connectionRef.current;
    if (!connection?.open) return false;
    try {
      connection.send(message);
      return true;
    } catch {
      return false;
    }
  }, []);

  const leave = useCallback(() => {
    intentionalRef.current = true;
    teardown(true);
    setPhaseSafe("idle");
    setIsHost(false);
    setRoomCode(null);
    setRemoteName(null);
    setPing(null);
    setError(null);
  }, [setPhaseSafe, teardown]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      intentionalRef.current = true;
      teardown(false);
    };
  }, [teardown]);

  return {
    phase,
    isHost,
    roomCode,
    remoteName,
    ping,
    error,
    hostRoom,
    joinRoom,
    send,
    leave,
  };
}
