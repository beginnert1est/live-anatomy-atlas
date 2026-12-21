"""
Moves vessels out of the stomach. Used by export_whole_body.py.

In Z-Anatomy the splenic vein and artery run inside the back of the stomach, and branch ends of the marginal and
superior mesenteric arteries reach up into it. Here the splenic vessels run behind the stomach to the hilum of the
spleen, and the branch ends stop below it.

They are reconstructions: see MODEL_CHANGES.md. The shapes are in stomach.json, in centimetres, stored like those of
thorax.json.
"""

import os

import thorax

SHAPES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "stomach.json")


def correct(body):
    """Swap the vessels for their new shapes. Runs after thorax.py."""
    thorax.correct(body, SHAPES)
