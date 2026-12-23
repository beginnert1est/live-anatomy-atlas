import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { bodyColour } from "./crossSection";
import { withOwnColour } from "./ownColour";

const OWN_COLOURS: Array<[string, string]> = [
  ["Superior lobe of left lung", "#E2ACA3"],
  ["Middle lobe of right lung", "#E2ACA3"],
  ["Inferior lobe of right lung", "#E2ACA3"],
  ["Pleura", "#E2ACA3"],
  ["Pericardium", "#A94A43"],
  ["Left ventricle", "#A94A43"],
  ["Right atrium", "#A94A43"],
  ["Anterior papillary muscle of left ventricle", "#A94A43"],
  ["Septal leaflet of right atrioventricular valve", "#A94A43"],
  ["Liver", "#8A4C38"],
  ["Posterior segment of liver (I)", "#8A4C38"],
  ["Spleen", "#7A4C6E"],
  ["Stomach", "#D29E88"],
  ["Duodenum", "#D29E88"],
  ["Pancreas", "#DDB784"],
  ["Kidney", "#B4683F"],
  ["Suprarenal gland", "#D6B464"],
  ["Jejunum", "#D4958A"],
  ["Ileum", "#D4958A"],
  ["Caecum", "#C08470"],
  ["Ascending colon", "#C08470"],
  ["Transverse colon", "#C08470"],
  ["Descending colon", "#C08470"],
  ["Sigmoid colon", "#C08470"],
  ["Rectum", "#C08470"],
  ["Anal canal", "#C08470"],
  ["Vermiform appendix", "#C08470"],
  ["Free taenia", "#AC7260"],
  ["Mesocolic taenia", "#AC7260"],
  ["Omental taenia", "#AC7260"],
  ["Greater omentum", "#E3C39A"],
  ["Lesser omentum", "#E3C39A"],
  ["Mesocolon", "#DDB596"],
  ["Meso-appendix", "#DDB596"],
];

function plain(colour = "#A77266") {
  const material = new THREE.MeshStandardMaterial({ color: colour });
  material.userData.plainColour = true;
  return material;
}

describe("organ colours on the body", () => {
  it("give each listed part its own colour", () => {
    for (const [name, colour] of OWN_COLOURS)
      expect(bodyColour(name), name).toBe(colour);
  });

  it("leave other parts in their layer colour", () => {
    for (const name of [
      "Trachea",
      "Inferior lobar bronchus",
      "Mucosa of stomach",
      "Gallbladder",
      "Urinary bladder",
      "Thoracic aorta",
      "Biceps brachii",
      "Ureter",
    ]) {
      expect(bodyColour(name), name).toBeNull();
    }
  });
});

describe("withOwnColour", () => {
  it("draws a plain material in the part’s own colour, keeping how it is faded", () => {
    const faded = plain();
    faded.transparent = true;
    faded.opacity = 0.4;
    const drawn = withOwnColour(faded, "Liver") as THREE.MeshStandardMaterial;
    expect(drawn).not.toBe(faded);
    expect(`#${drawn.color.getHexString().toUpperCase()}`).toBe("#8A4C38");
    expect(drawn.opacity).toBe(0.4);
    expect(drawn.userData.plainColour).toBe(true);
    expect(faded.color.getHexString()).toBe("a77266");
  });

  it("lets highlights win: a material that is not plain is left as it is", () => {
    const highlight = new THREE.MeshStandardMaterial({ color: "#E0A030" });
    expect(withOwnColour(highlight, "Liver")).toBe(highlight);
  });

  it("leaves parts with no colour of their own alone", () => {
    const base = plain();
    expect(withOwnColour(base, "Gallbladder")).toBe(base);
  });

  it("makes one copy per material and colour, and disposes it with the material", () => {
    const base = plain();
    const liver = withOwnColour(base, "Liver");
    expect(withOwnColour(base, "Posterior segment of liver (I)")).toBe(liver);
    expect(withOwnColour(base, "Spleen")).not.toBe(liver);
    let disposed = false;
    liver.addEventListener("dispose", () => (disposed = true));
    base.dispose();
    expect(disposed).toBe(true);
    expect(withOwnColour(base, "Liver")).not.toBe(liver);
  });
});
