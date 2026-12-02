import { ImageResponse } from "next/og";

export const alt = "Pawnstorm — free chess, real analysis";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const squares = Array.from({ length: 8 }, (_, index) => index);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#08130c",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          color: "#e7f8d7",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 58,
              height: 58,
              borderRadius: 4,
              backgroundColor: "#112417",
              color: "#f4ffe7",
              fontSize: 38,
              paddingTop: 6,
              border: "1px solid #3c6548",
            }}
          >
            ♟
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>
              pawnstorm
            </span>
            <span
              style={{
                fontSize: 14,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#8db07a",
              }}
            >
              Free chess, actually free
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 72 }}>
          <span
            style={{
              fontSize: 106,
              lineHeight: 0.95,
              letterSpacing: "-0.04em",
              fontFamily: "Georgia, serif",
            }}
          >
            The whole game.
          </span>
          <span
            style={{
              fontSize: 106,
              lineHeight: 1,
              letterSpacing: "-0.04em",
              fontFamily: "Georgia, serif",
              fontStyle: "italic",
              color: "#a3e635",
            }}
          >
            Not a demo.
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginTop: "auto",
          }}
        >
          <span style={{ fontSize: 24, color: "#8db07a" }}>
            Play · Analyse · Ratings · Theme studio
          </span>
          <div style={{ display: "flex", flexDirection: "row", gap: 4 }}>
            {squares.map((square) => (
              <div
                key={square}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 2,
                  backgroundColor: square % 2 === 0 ? "#3c6548" : "#c8dfa3",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
