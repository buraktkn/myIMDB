/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        salon: "#120c10", // karartılmış salon
        koltuk: "#1f161b", // yüzeyler
        cizgi: "#3a2b32",
        perde: "#f6efe6", // ana metin
        los: "#b9aaa6", // ikincil metin
        isik: "#f5b919", // projektör ışığı, vurgu
        kadife: "#d0334b",
      },
      fontFamily: {
        sans: ['"Instrument Sans Variable"', "system-ui", "sans-serif"],
        afis: ['"Big Shoulders Variable"', "Impact", "sans-serif"],
      },
    },
  },
  plugins: [],
};
