import React from "react";
import { createRoot } from "react-dom/client";
import Bones from "./Bones.jsx";

function start(initial) {
  createRoot(document.getElementById("root")).render(<Bones initial={initial || {}} />);
}

const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start);
else start((hot && hot.data) || {});
