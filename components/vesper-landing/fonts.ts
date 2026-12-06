import localFont from "next/font/local";

// Variables are namespaced so they never collide with the host app's own fonts.
// They are applied on the landing wrapper (and the portalled mobile menu), not on <html>.
export const vesperSans = localFont({
  src: "./fonts/albert-sans-latin-wght-normal.woff2",
  variable: "--vesper-font-sans",
  display: "swap",
  weight: "100 900",
});

export const vesperSerif = localFont({
  src: [
    { path: "./fonts/crimson-pro-latin-wght-normal.woff2", style: "normal" },
    { path: "./fonts/crimson-pro-latin-wght-italic.woff2", style: "italic" },
  ],
  variable: "--vesper-font-serif",
  display: "swap",
  weight: "200 900",
});

export const vesperFontVars = `${vesperSans.variable} ${vesperSerif.variable}`;
