/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Temple Noir palette (design 1.2). Allowed text pairs are in design 1.3, plus one added by
      // review finding 7: ivory on emerald, 6.87:1, body (the look saving as a pill on dark grounds,
      // where emerald text would be 2.56:1 on noir). Emerald text stays on ivory (6.87) and sandal (5.67).
      colors: {
        noir: { DEFAULT: "#0D0A08", 2: "#1A130F", 3: "#241A14" },
        kumkum: { DEFAULT: "#3A0B14", 2: "#5C1222" },
        ivory: "#F7F1E6",
        sandal: { DEFAULT: "#EADBC4", 2: "#E2CFB2" },
        ink: { DEFAULT: "#1A1410", 2: "#5A4C40" },
        cream: { 2: "#CDBFA9", 3: "#A8977F" },
        gold: { 1: "#7A5A22", 2: "#C9A14A", 3: "#F3DE9A", 4: "#B8893B", ink: "#D9B866" },
        maroon: { ink: "#7A1F2B" },
        ruby: "#B0213A",
        emerald: "#0E5E4A",
        error: { DEFAULT: "#A3172C", dark: "#FF9C9C" },
        // The hairline that replaces shadows on dark surfaces (design 1.7).
        hairline: "rgba(243, 222, 154, 0.14)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-sans)"],
      },
      // Type scale (design 1.4). Fluid sizes interpolate between 360 and 1440px wide.
      // Prefer the t-* classes in index.css, which add the family, case and figures.
      fontSize: {
        "display-xl": ["clamp(64px, 6.667vw + 40px, 136px)", { lineHeight: "0.92", letterSpacing: "-0.02em", fontWeight: "500" }],
        display: ["clamp(40px, 4.074vw + 25.33px, 84px)", { lineHeight: "0.98", letterSpacing: "-0.015em", fontWeight: "500" }],
        title: ["clamp(32px, 2.222vw + 24px, 56px)", { lineHeight: "1.04", letterSpacing: "-0.01em", fontWeight: "500" }],
        heading: ["clamp(22px, 0.741vw + 19.33px, 30px)", { lineHeight: "1.1", letterSpacing: "-0.005em", fontWeight: "500" }],
        card: ["clamp(17px, 0.37vw + 15.67px, 21px)", { lineHeight: "1.15", letterSpacing: "0", fontWeight: "500" }],
        numeral: ["clamp(48px, 5.926vw + 26.67px, 112px)", { lineHeight: "1", letterSpacing: "-0.01em", fontWeight: "500" }],
        lead: ["clamp(18px, 0.278vw + 17px, 21px)", { lineHeight: "1.5", letterSpacing: "0", fontWeight: "400" }],
        body: ["clamp(16px, 0.093vw + 15.67px, 17px)", { lineHeight: "1.6", letterSpacing: "0", fontWeight: "400" }],
        small: ["14px", { lineHeight: "1.45", letterSpacing: "0", fontWeight: "500" }],
        label: ["clamp(12px, 0.093vw + 11.67px, 13px)", { lineHeight: "1.3", letterSpacing: "0.16em", fontWeight: "650" }],
        price: ["clamp(15px, 0.278vw + 14px, 18px)", { lineHeight: "1.2", letterSpacing: "0", fontWeight: "700" }],
        button: ["clamp(13px, 0.093vw + 12.67px, 14px)", { lineHeight: "1", letterSpacing: "0.12em", fontWeight: "650" }],
      },
      // 4px base (design 1.7).
      spacing: {
        s1: "4px",
        s2: "8px",
        s3: "12px",
        s4: "16px",
        s5: "20px",
        s6: "24px",
        s7: "32px",
        s8: "40px",
        s9: "48px",
        s10: "64px",
        s11: "80px",
        s12: "96px",
        s13: "128px",
        s14: "160px",
      },
      maxWidth: {
        measure: "62ch",
      },
      // Radii (design 1.7): photos inside frames, inputs, cards and popovers, sheets, pills.
      borderRadius: {
        photo: "2px",
        input: "8px",
        card: "12px",
        sheet: "20px",
        pill: "999px",
      },
      // Elevation on ivory (design 1.7). Dark surfaces use the hairline colour instead.
      boxShadow: {
        ivory: "0 1px 0 rgba(26, 20, 16, 0.06), 0 18px 40px -18px rgba(58, 11, 20, 0.28)",
      },
      // Layers (design 1.7). The DEV pill (9999) uses inline styles.
      zIndex: {
        filters: "20",
        header: "40",
        bottom: "40",
        menu: "45",
        scrim: "50",
        sheet: "60",
        zoom: "70",
        toast: "80",
        fly: "85",
        cursor: "90",
      },
      // The motion curves from src/lib/motion.ts (design 7.1), for CSS transitions.
      transitionTimingFunction: {
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
        standard: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        in: "cubic-bezier(0.5, 0, 0.75, 0)",
      },
      screens: {
        // Pointer-only effects: cursor ring, magnetic buttons, loupe, hover styles (design 1.7).
        fine: { raw: "(hover: hover) and (pointer: fine)" },
        // From here the laptop header shows How it works, FAQ and Visit inline; below it they
        // fold into "More" (review finding 6).
        wide: { raw: "(min-width: 1180px)" },
      },
    },
  },
  plugins: [],
};
