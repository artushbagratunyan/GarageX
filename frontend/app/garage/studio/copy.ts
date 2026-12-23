// GarageX currently ships English only. Keep studio copy together for localization.
export const labels = {
  inspect: "3D vehicle. Use arrow keys to rotate, plus and minus to zoom, and Home to reset.",
  controls: "Camera controls", out: "Zoom out", in: "Zoom in", reset: "Reset camera",
  spin: "Auto rotate", full: "Fullscreen", exit: "Exit fullscreen",
  fullError: "Fullscreen is unavailable in this window.",
  loading: "Loading 3D vehicle…",
  webgl: "WebGL 2 is unavailable. Use the image view or try a browser with hardware acceleration.",
  lost: "The graphics connection was lost. Retry the 3D view.",
  failed: "Couldn’t load the 3D vehicle. Check your connection and retry.",
  unavailable: "3D is unavailable for this vehicle.",
  demo: "3D demo", demoBadge: "Demonstration model",
  demoNote: "Try the GarageX demonstration coupe. Demo paint is temporary and stays separate from your vehicle.",
  noPhoto: "No reference image is available for this variant.",
  noPaint: "This model has no verified paintable panels.",
  customize: "Customize", body: "Body paint", finish: "Finish", custom: "Custom color",
  hex: "HEX color", invalid: "Enter # followed by six hexadecimal digits.",
  restore: "Restore original paint", save: "Save customization", saving: "Saving…",
  cancel: "Cancel", saved: "Paint saved.", retry: "Retry 3D",
  change: "Modified model", render: "Illustrative render. Equipment and finish may vary.",
  drag: "Drag to rotate · Scroll or pinch to zoom", view: "Vehicle view", image: "2D image", model: "3D view",
  independent: "This preview leaves your recorded vehicle color unchanged.",
  finishes: { glossy: "Glossy", metallic: "Metallic", matte: "Matte" },
  appearances: { solid: "Solid color", m_performance: "M Performance livery" },
};

export const colors = [
  ["Jet Black", "#151515"], ["Alpine White", "#F5F5F5"], ["Racing Red", "#C1121F"],
  ["Royal Blue", "#2454C6"], ["Racing Green", "#164A35"], ["Nardo Grey", "#82868B"],
  ["Silver Metallic", "#B8BCC2"], ["Racing Yellow", "#F5C518"], ["Midnight Purple", "#48266E"],
  ["Orange", "#FF6900"], ["Burgundy", "#681C32"], ["Champagne Gold", "#C9A96E"],
] as const;
