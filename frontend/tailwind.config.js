/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navale: {
          green: "#123d2b",
          green2: "#1d573b",
          lime: "#d8ef9a",
          cream: "#f8f7ef",
          ink: "#18251d",
          muted: "#667168",
          red: "#b82025",
          gold: "#f3c943",
          line: "#e5e8df",
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', "sans-serif"],
        display: ["Manrope", "sans-serif"],
      },
    },
  },
  plugins: [],
};

