export function Brand() {
  return (
    <header>
      <span aria-label="ab-kar">
        <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
          <path
            fill="#ffca42"
            d="M1 34 14 6h10L11 34zM17 34l7-15 6-13 9 28H29l-2-9-4 9z"
          />
        </svg>
        ab-kar
      </span>
      <small>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M21 16v-2l-8-5V4a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5V19l-2 2v1l3.5-1 3.5 1v-1l-2-2v-5.5Z" />
        </svg>{" "}
        HYD
      </small>
    </header>
  );
}
export function Hero() {
  return (
    <div className="intro">
      <h1>
        Share a cab.
        <br />
        <strong>Split the fare.</strong>
      </h1>
      <p>Meet riders arriving at Hyderabad airport who are heading your way.</p>
      <video
        className="demo"
        controls
        playsInline
        preload="metadata"
        poster="/demo.jpg"
        src="/demo.mp4"
        width="960"
        height="540"
        aria-label="How ab-kar works"
      >
        <a href="/demo.mp4">Watch the ab-kar demo</a>
      </video>
    </div>
  );
}
export function TabIcon({ i }: { i: number }) {
  const paths = [
    "M12 5v14M5 12h14M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
    "M14 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M11.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4q6 3 0 6M17 14q5 1 5 6",
    "M3 18v-7l3-7h12l3 7v7zM3 11h18M5 18v2M19 18v2M7 14h1m8 0h1",
    "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z",
  ];
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[i]} />
    </svg>
  );
}
