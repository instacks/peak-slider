import terser from "@rollup/plugin-terser";
import serve from "rollup-plugin-serve";
import livereload from "rollup-plugin-livereload";

const isDev = process.env.ROLLUP_WATCH === "true";

export default [
    {
        input: "src/peak-slider.js",
        output: [
            { file: "dist/peak-slider.js", format: "umd", name: "PeakSlider", sourcemap: true },
            // Keep the /*! header (license and what the script is) in the minified file
            { file: "dist/peak-slider.min.js", format: "umd", name: "PeakSlider", plugins: [terser({ format: { comments: /^!/ } })], sourcemap: true },
            { file: "dist/peak-slider.esm.js", format: "esm", sourcemap: true }
        ],
        plugins: [
            // Dev server: http://localhost:3000/demo/index.html
            isDev &&
            serve({
                open: true,
                openPage: "/demo/index.html",
                verbose: true,
                host: "localhost",
                port: 3000
            }),

            isDev && livereload({ watch: ["dist", "demo"] })
        ]
    }
];
