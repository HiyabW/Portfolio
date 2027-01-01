import React from "react";
import { TokyoAfterfall } from "../../tokyoAfterfall/TokyoAfterfall.tsx";

/** The playable prototype, over the whole window. */
const TokyoAfterfallPlayPage = () => (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999 }}>
        <TokyoAfterfall />
    </div>
);

export default TokyoAfterfallPlayPage;
