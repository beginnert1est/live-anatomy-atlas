"""
Moves the left brachiocephalic vein out of the strap muscles and the left main bronchus off the pericardium. Used by
export_whole_body.py.

In Z-Anatomy the left brachiocephalic vein runs through sternohyoid and sternothyroid behind the manubrium, and the
end of the left main bronchus sinks into the pericardium. Here the vein is flatter and lies behind the muscles, which
are thinner where they cross it, and the floor of the bronchus rests on the pericardium.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in mediastinum.json, in centimetres, stored like those
of thorax.json.
"""

import os

import thorax

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mediastinum.json")


def correct(body):
    """Swap the parts for their new shapes. Runs after stomach.py."""
    thorax.correct(body, SHAPES)
