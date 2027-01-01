// Small pixel pictures for the settings slots, drawn as text. "#" takes the
// slot's color and "o" is a dimmer shade of it.
const PICTURES = {
    colors: [
        "..####......",
        ".######.....",
        ".#.##.#.....",
        ".######.oo..",
        "..####.oooo.",
        ".######o.oo.",
        "########ooo.",
        "########oo..",
        "########ooo.",
        ".######oooo.",
        ".##..##oooo.",
        ".##..##o..o.",
    ],
    size: [
        "............",
        "...###.###..",
        "..#########.",
        "..#########.",
        "..#########.",
        "...#######..",
        "oo.o#####...",
        "oooo.###....",
        "oooo..#.....",
        ".oo.........",
        "............",
        "............",
    ],
    colorblind: [
        "............",
        "............",
        "...######...",
        "..########..",
        ".###.oo.###.",
        "###.oooo.###",
        "###.oooo.###",
        ".###.oo.###.",
        "..########..",
        "...######...",
        "............",
        "............",
    ],
    contrast: [
        "....####....",
        "..###...##..",
        ".####.....#.",
        ".####.....#.",
        "#####......#",
        "#####......#",
        "#####......#",
        "#####......#",
        ".####.....#.",
        ".####.....#.",
        "..###...##..",
        "....####....",
    ],
    sound: [
        "............",
        "....##....o.",
        "...###.o...o",
        "..####..o..o",
        "######..o..o",
        "######..o..o",
        "######..o..o",
        "######..o..o",
        "..####..o..o",
        "...###.o...o",
        "....##....o.",
        "............",
    ],
    hide: [
        "............",
        "............",
        "............",
        ".##......##.",
        ".###....###.",
        "..###..###..",
        "...######...",
        "....####....",
        ".....##.....",
        "............",
        "oooooooooooo",
        "............",
    ],
};

export type Picture = keyof typeof PICTURES;

export function PixelIcon({ name }: { name: Picture }) {
    return (
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
            {PICTURES[name].flatMap((row, y) =>
                // Runs of the same shade become one wider block.
                Array.from(row.matchAll(/#+|o+/g)).map((m) => (
                    <rect key={`${y}-${m.index}`} x={m.index} y={y} width={m[0].length} height={1} fill="currentColor" opacity={m[0][0] === "o" ? 0.55 : 1} />
                )),
            )}
        </svg>
    );
}
