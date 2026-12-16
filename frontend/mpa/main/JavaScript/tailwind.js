tailwind.config = {
    darkMode: "class",

    theme: {
        extend: {

            /* =========================================================
               COLORS
               ========================================================= */

            colors: {

                /* Main  Color */
                "normal": "#03195b",
                "button-hover": "rgba(203, 233, 253, 0.14)",
                "button-active": "rgba(55, 129, 252, 0.24)",
                "text-hover": "#cbe9fd",
                "text-active": "#ffffff",

                /* Primary */
                "primary": "#1951fc",
                "primary-container": "#3781fc",
                "primary-fixed": "#cbe9fd",
                "primary-fixed-dim": "#8ac5fe",

                "on-primary": "#ffffff",
                "on-primary-container": "#ffffff",
                "on-primary-fixed": "#03195b",
                "on-primary-fixed-variant": "#0b2cb1",

                /* Secondary */
                "secondary": "#0b2cb1",
                "secondary-container": "#cbe9fd",
                "secondary-fixed": "#cbe9fd",
                "secondary-fixed-dim": "#3781fc",

                "on-secondary": "#ffffff",
                "on-secondary-container": "#03195b",
                "on-secondary-fixed": "#03195b",
                "on-secondary-fixed-variant": "#0b2cb1",

                /* Tertiary */
                "tertiary": "#006242",
                "tertiary-container": "#007d55",
                "tertiary-fixed": "#6ffbbe",
                "tertiary-fixed-dim": "#4edea3",

                "on-tertiary": "#ffffff",
                "on-tertiary-container": "#bdffdb",
                "on-tertiary-fixed": "#002113",
                "on-tertiary-fixed-variant": "#005236",

                /* =====================================================
                   SURFACE
                   Main = Tailwind 2
                   Legacy = Tailwind 1
                   ===================================================== */

                "surface": "#f0f6fe",
                "surface-legacy": "#f2f8ff",

                "surface-bright": "#f5f9ff",
                "surface-bright-legacy": "#f5f9ff",

                "surface-dim": "#d5e7fc",
                "surface-dim-legacy": "#cbe9fd",

                "surface-variant": "#e1effe",
                "surface-variant-legacy": "#d9ecfe",

                "surface-container-lowest": "#ffffff",

                "surface-container-low": "#eef5ff",
                "surface-container-low-legacy": "#eef5ff",

                "surface-container": "#e6f0fe",
                "surface-container-legacy": "#e4effe",

                "surface-container-high": "#dceafe",
                "surface-container-high-legacy": "#d8e9fe",

                "surface-container-highest": "#cbe9fd",
                "surface-container-highest-legacy": "#cbe9fd",

                /* Text */
                "on-surface": "#03195b",
                "on-surface-variant": "#2d4278",

                /* Background */
                "background": "#f0f6fe",
                "background-legacy": "#f2f8ff",

                "on-background": "#03195b",
                "on-background-legacy": "#03195b",

                /* Outline */
                "outline": "#576fa3",
                "outline-variant": "#b7d3fb",

                /* Inverse */
                "inverse-surface": "#03195b",
                "inverse-on-surface": "#cbe9fd",
                "inverse-primary": "#cbe9fd",

                /* Tint */
                "surface-tint": "#1951fc",

                /* Error */
                "error": "#ba1a1a",
                "error-container": "#ffdad6",
                "on-error": "#ffffff",
                "on-error-container": "#93000a"
            },


            /* =========================================================
               BORDER RADIUS
               Both versions match
               ========================================================= */

            borderRadius: {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "full": "9999px"
            },


            /* =========================================================
               SPACING
               Combined V1 + V2
               ========================================================= */

            spacing: {

                /* Tailwind 1 tokens */
                "base": "8px",
                "gutter": "24px",

                "margin-sm": "8px",
                "margin-md": "16px",
                "margin-lg": "32px",
                "container-padding": "24px",

                /* Tailwind 2 tokens */
                "xs": "4px",
                "sm": "8px",
                "md": "16px",
                "lg": "24px",
                "xl": "32px",
                "2xl": "48px",
                "3xl": "64px",

                "container-max": "1280px",

                /* Tailwind 1 original conflicting values */
                "base-legacy": "4px",
                "gutter-legacy": "16px"
            },


            /* =========================================================
               FONT FAMILY
               Combined V1 + V2
               ========================================================= */

            fontFamily: {

                /* Standard default font mappings */
                "sans": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "mono": ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],

                /* Body */
                "body-sm": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "body-md": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "body-lg": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],

                /* Headlines */
                "headline-sm": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "headline-md": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "headline-lg": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "headline-lg-mobile": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],

                /* Display */
                "display-lg": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
                "display-lg-mobile": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],

                /* Labels */
                "label-md": ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],

                /* Code */
                "code": ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
                "code-sm": ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"]
            },


            /* =========================================================
               FONT SIZE
               Combined V1 + V2
               ========================================================= */

            fontSize: {

                /* -------------------------
                   Display
                   ------------------------- */

                "display-lg": [
                    "48px",
                    {
                        lineHeight: "56px",
                        letterSpacing: "-0.02em",
                        fontWeight: "700"
                    }
                ],

                "display-lg-mobile": [
                    "28px",
                    {
                        lineHeight: "36px",
                        letterSpacing: "-0.02em",
                        fontWeight: "700"
                    }
                ],


                /* -------------------------
                   Headlines
                   ------------------------- */

                "headline-lg": [
                    "32px",
                    {
                        lineHeight: "40px",
                        letterSpacing: "-0.01em",
                        fontWeight: "600"
                    }
                ],

                "headline-md": [
                    "24px",
                    {
                        lineHeight: "32px",
                        fontWeight: "600"
                    }
                ],

                "headline-lg-mobile": [
                    "24px",
                    {
                        lineHeight: "32px",
                        letterSpacing: "-0.01em",
                        fontWeight: "600"
                    }
                ],

                "headline-sm": [
                    "20px",
                    {
                        lineHeight: "28px",
                        fontWeight: "600"
                    }
                ],


                /* -------------------------
                   Body
                   ------------------------- */

                "body-lg": [
                    "18px",
                    {
                        lineHeight: "28px",
                        fontWeight: "400"
                    }
                ],

                "body-md": [
                    "16px",
                    {
                        lineHeight: "24px",
                        fontWeight: "400"
                    }
                ],

                "body-sm": [
                    "14px",
                    {
                        lineHeight: "20px",
                        fontWeight: "400"
                    }
                ],


                /* -------------------------
                   Labels
                   ------------------------- */

                "label-md": [
                    "14px",
                    {
                        lineHeight: "20px",
                        fontWeight: "500"
                    }
                ],


                /* -------------------------
                   Code
                   ------------------------- */

                "code": [
                    "13px",
                    {
                        lineHeight: "20px",
                        fontWeight: "400"
                    }
                ],

                "code-sm": [
                    "13px",
                    {
                        lineHeight: "20px",
                        fontWeight: "400"
                    }
                ]
            }
        }
    }
};