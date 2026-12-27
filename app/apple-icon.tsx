import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#133A2B",
          borderRadius: 36,
        }}
      >
        <svg viewBox="0 0 64 64" width="128" height="128" fill="none">
          <path
            d="M42.5 39.2A16.5 16.5 0 1 1 24.8 17.5a13.2 13.2 0 0 0 17.7 21.7Z"
            fill="#FFFFFF"
          />
          <path
            d="M44 19l1.1 2.9 2.9 1.1-2.9 1.1L44 27l-1.1-2.9-2.9-1.1 2.9-1.1L44 19Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
