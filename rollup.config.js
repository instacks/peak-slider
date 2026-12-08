import copy from "rollup-plugin-copy";
import terser from "@rollup/plugin-terser";
import serve from "rollup-plugin-serve";
import livereload from "rollup-plugin-livereload";

const isDev = process.env.ROLLUP_WATCH === "true";

export default [
    {
        input: "src/peak-slider.js",
        output: [
            { file: "dist/peak-slider.js", format: "umd", name: "PeakSlider", sourcemap: true },
            { file: "dist/peak-slider.min.js", format: "umd", name: "PeakSlider", plugins: [terser()], sourcemap: true },
            { file: "dist/peak-slider.esm.js", format: "esm", sourcemap: true }
        ],
        plugins: [
            copy({
                targets: [
                    { src: "src/peak-slider.css", dest: "dist" }
                ],
                verbose: true
            }),

            // Dev server
            isDev &&
            serve({
                open: true,          // auto-open browser
                openPage: "/demo/index.html",
                verbose: true,
                host: "localhost",
                port: 3000
            }),

            // Live reload
            isDev && livereload({ watch: ["dist", "demo"] })
        ]
    }
];
