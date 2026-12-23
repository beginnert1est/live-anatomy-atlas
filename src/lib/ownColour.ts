import * as THREE from "three";
import { bodyColour } from "./crossSection";

/** For each material, its copies in the parts' own colours, by colour. */
const COPIES = new WeakMap<THREE.Material, Map<string, THREE.Material>>();

/**
 * The material a part is drawn with, in the part's own colour when it has one.
 *
 * Only plain materials change: the layer's own colour, faded or dimmed. Highlights, hover and
 * quiz materials are left as they are, so they still stand out. Each copy is made once and goes
 * when the material it was made from is disposed.
 */
export function withOwnColour(
  material: THREE.Material,
  baseName: string,
): THREE.Material {
  const colour = material.userData.plainColour ? bodyColour(baseName) : null;
  if (!colour || !("color" in material)) return material;
  let copies = COPIES.get(material);
  if (!copies) {
    const made = new Map<string, THREE.Material>();
    copies = made;
    COPIES.set(material, made);
    material.addEventListener("dispose", () => {
      made.forEach((copy) => copy.dispose());
      COPIES.delete(material);
    });
  }
  let copy = copies.get(colour);
  if (!copy) {
    copy = material.clone();
    (copy as THREE.MeshStandardMaterial).color.set(colour);
    copies.set(colour, copy);
  }
  return copy;
}
