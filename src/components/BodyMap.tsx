import React from 'react';
import { SLICE_AXES } from '../lib/crossSection';
import type { SliceAxis } from '../types/anatomy';
import type { SliceExtent } from './SliceControls';

// Outlines traced from the atlas model itself, in centimetres with the floor at y = 0, so a line
// drawn at a slice position falls at the true level. Front: patient's left on the right.
const FRONT_OUTLINE =
  'M-0.4 -170.7L2.1 -170.4L5.0 -168.9L7.0 -167.2L7.9 -165.1L8.0 -161.5L4.8 -150.7L4.9 -148.1L5.8 -145.9L7.5 -144.4L9.7 -143.4L19.7 -141.3L21.8 -139.2L23.2 -136.4L23.6 -132.7L22.8 -129.2L22.8 -126.5L24.4 -116.1L26.2 -111.9L27.5 -107.3L28.0 -101.0L27.8 -92.8L28.1 -90.5L29.5 -85.4L32.0 -82.1L33.1 -78.7L33.1 -77.8L32.6 -77.6L31.4 -79.4L30.8 -79.5L30.5 -79.0L30.9 -75.2L31.7 -73.2L31.8 -71.6L31.1 -71.8L29.2 -75.2L28.7 -74.9L28.7 -70.6L27.9 -71.2L26.8 -74.5L26.2 -72.1L25.9 -71.8L25.4 -72.0L24.6 -75.7L24.1 -75.5L23.4 -73.6L22.8 -73.5L23.0 -77.3L22.7 -80.2L23.6 -84.0L23.3 -88.4L18.6 -103.1L18.2 -106.6L18.4 -112.5L16.8 -119.8L16.3 -120.6L15.7 -120.4L14.3 -116.1L13.3 -109.1L12.3 -106.1L12.1 -103.3L13.5 -98.2L15.1 -94.1L15.6 -91.5L15.7 -85.7L15.0 -79.9L16.1 -72.4L16.3 -67.2L15.3 -57.8L12.7 -48.5L13.0 -46.1L12.7 -39.0L13.5 -34.5L13.6 -28.7L10.8 -11.5L10.9 -7.9L11.6 -5.0L12.4 -3.5L14.3 -1.6L13.9 -0.8L13.1 -0.6L7.1 -0.8L6.1 -1.2L5.4 -2.3L5.4 -3.7L4.8 -5.6L4.5 -8.9L5.5 -11.7L5.8 -17.7L3.4 -29.2L3.4 -33.3L4.1 -39.2L2.9 -42.4L2.1 -47.4L1.9 -54.2L1.1 -61.4L1.0 -73.1L0.3 -74.2L-0.5 -74.1L-1.0 -73.1L-1.1 -61.5L-1.9 -54.2L-2.1 -47.4L-2.9 -42.4L-4.1 -39.2L-3.4 -33.2L-3.4 -29.2L-5.8 -17.8L-5.5 -11.6L-4.5 -8.9L-5.4 -2.3L-6.1 -1.2L-7.1 -0.8L-13.1 -0.6L-14.3 -1.3L-14.1 -2.0L-12.4 -3.5L-11.6 -5.0L-11.0 -7.1L-10.8 -11.5L-13.6 -28.7L-13.6 -33.4L-12.7 -39.1L-13.0 -44.1L-12.7 -48.5L-15.1 -56.7L-16.2 -64.7L-16.2 -71.4L-15.0 -80.0L-15.7 -85.7L-15.7 -90.6L-15.1 -94.1L-13.5 -98.2L-12.1 -103.3L-12.2 -105.5L-13.3 -109.1L-14.1 -115.3L-15.7 -120.4L-16.3 -120.6L-16.8 -119.8L-18.4 -112.6L-18.3 -105.1L-19.1 -100.9L-22.2 -92.5L-23.3 -88.4L-23.6 -84.0L-22.7 -80.3L-23.0 -77.3L-22.7 -73.7L-22.9 -73.4L-23.4 -73.6L-24.1 -75.5L-24.6 -75.7L-25.4 -72.0L-25.9 -71.8L-26.2 -72.1L-26.8 -74.5L-27.9 -71.2L-28.7 -70.6L-28.7 -74.9L-29.2 -75.2L-31.1 -71.8L-31.8 -71.6L-31.9 -72.4L-30.9 -75.2L-30.5 -79.0L-31.2 -79.5L-32.5 -77.7L-33.1 -77.8L-32.2 -81.7L-29.4 -85.6L-28.0 -91.0L-28.0 -100.8L-27.5 -107.3L-26.4 -111.3L-24.5 -115.6L-22.8 -126.5L-22.8 -129.2L-23.6 -132.9L-23.1 -136.7L-21.5 -139.6L-19.7 -141.3L-9.7 -143.4L-7.5 -144.4L-5.8 -145.9L-4.9 -148.1L-4.8 -150.7L-8.0 -161.5L-7.9 -165.1L-7.0 -167.2L-4.8 -169.1L-2.7 -170.2Z';
// Side view facing right, without the hands.
const SIDE_OUTLINE =
  'M-1.9 -170.7L0.3 -170.6L3.4 -169.8L5.3 -169.0L7.4 -167.2L9.0 -164.4L9.0 -160.0L11.6 -156.0L11.1 -155.0L9.8 -154.4L9.3 -152.2L8.2 -149.9L7.2 -149.2L5.0 -149.0L3.8 -146.2L4.0 -144.4L5.9 -140.1L9.7 -134.2L12.5 -128.5L12.8 -126.4L12.1 -121.9L12.6 -118.3L12.6 -112.4L11.7 -109.6L11.6 -106.3L10.6 -103.5L10.8 -99.1L10.2 -95.4L8.0 -89.2L5.9 -84.9L5.5 -80.9L4.8 -79.6L4.8 -76.6L6.1 -70.6L6.1 -65.0L4.9 -56.9L2.9 -49.6L1.8 -47.0L1.9 -44.6L0.8 -41.8L1.1 -39.1L0.5 -37.0L0.5 -30.1L-1.6 -15.4L-1.5 -11.7L-0.4 -9.2L6.9 -4.3L9.8 -2.8L12.8 -1.9L13.1 -1.6L12.9 -1.0L11.4 -0.7L4.8 -0.6L0.4 -1.3L-7.3 -1.1L-8.3 -1.5L-9.3 -3.1L-8.1 -9.9L-7.9 -15.1L-8.6 -22.2L-9.9 -25.8L-10.5 -29.0L-10.8 -33.9L-10.0 -39.2L-7.2 -46.8L-7.8 -64.4L-6.4 -75.8L-9.8 -80.6L-10.9 -83.1L-11.3 -85.2L-10.9 -90.0L-8.8 -94.8L-8.2 -103.3L-10.1 -112.9L-10.5 -117.8L-12.8 -126.0L-13.1 -131.5L-12.3 -136.3L-10.9 -140.7L-9.4 -144.3L-6.7 -148.4L-6.1 -150.5L-6.5 -154.1L-10.3 -159.8L-10.3 -163.7L-9.2 -166.7L-7.2 -168.9L-5.2 -170.1Z';

const VIEW = { left: -38, top: -174, width: 76, height: 178 };

interface BodyMapProps {
  axis: SliceAxis;
  /** Slice position in metres. */
  position: number;
  extent: SliceExtent | null;
  onMove: (position: number) => void;
  className?: string;
}

/** Small figure showing where the cut is. Drag for a quick move; the slider does the fine one. */
export const BodyMap: React.FC<BodyMapProps> = ({ axis, position, extent, onMove, className }) => {
  const isSide = axis === 'coronal';
  const isLevel = axis === 'axial';
  const normal = SLICE_AXES[axis].normal;
  const across = isSide ? 2 : 0;
  const at = position * 100;

  const moveTo = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!extent) return;
    const box = e.currentTarget.getBoundingClientRect();
    const metres = isLevel
      ? -(VIEW.top + ((e.clientY - box.top) / box.height) * VIEW.height) / 100
      : (VIEW.left + ((e.clientX - box.left) / box.width) * VIEW.width) / 100;
    onMove(Math.min(extent.max[normal], Math.max(extent.min[normal], metres)));
  };

  return (
    // The slider beside it does the same job for keyboards and screen readers
    <svg
      aria-hidden="true"
      data-body-map={axis}
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        moveTo(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) moveTo(e);
      }}
      className={`touch-none select-none ${isLevel ? 'cursor-ns-resize' : 'cursor-ew-resize'} ${className ?? ''}`}
    >
      <rect x={VIEW.left} y={VIEW.top} width={VIEW.width} height={VIEW.height} fill="transparent" />
      <path
        d={isSide ? SIDE_OUTLINE : FRONT_OUTLINE}
        className="fill-atlas-bone stroke-atlas-muted/50"
        strokeWidth={1}
        strokeLinejoin="round"
      />
      {extent && (
        <rect
          x={extent.min[across] * 100}
          y={-extent.max[1] * 100}
          width={(extent.max[across] - extent.min[across]) * 100}
          height={(extent.max[1] - extent.min[1]) * 100}
          rx={2}
          className="fill-atlas-ochre/15"
        />
      )}
      <line
        x1={isLevel ? VIEW.left + 1 : at}
        x2={isLevel ? VIEW.left + VIEW.width - 1 : at}
        y1={isLevel ? -at : VIEW.top + 1}
        y2={isLevel ? -at : VIEW.top + VIEW.height - 1}
        className="stroke-atlas-ochre"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
    </svg>
  );
};
