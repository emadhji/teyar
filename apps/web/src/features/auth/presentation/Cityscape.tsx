// Original layered vector landscape. All coordinates use the same 800 x 740 artboard.
function Tower() {
  return (
    <g fill="none" stroke="currentColor" strokeLinejoin="round">
      <path
        strokeWidth="6"
        d="M-83 450 -21 185 -8 52 0 0 8 52 21 185 83 450 M-68 385H68 M-49 304H49 M-35 239H35"
      />
      <path
        strokeWidth="3"
        d="M-84 450 68 385 -49 304 35 239 -21 185 16 132 -12 87 8 52 -4 28 M84 450 -68 385 49 304 -35 239 21 185 -16 132 12 87 -8 52 4 28 M-56 343H56 M-26 208H26 M-65 450 0 351 65 450 M-45 287 0 253 45 287 M-17 142H17"
      />
      {[52, 112, 175].map((y, i) => (
        <g key={y} transform={'translate(0 ' + y + ') scale(' + (0.76 + i * 0.14) + ' 1)'}>
          <path strokeWidth="5" d="M-104 0 -12 -24H12L104 0Z" />
          <path
            strokeWidth="2.6"
            d="M-85 0 -64 -10 -54 0 -38 -16 -25 0 -12 -24 12 0 25 -20 38 0 54 -13 64 0 75 -7 85 0"
          />
          {[-96, 96].map((x) => (
            <g key={x} transform={'translate(' + x + ' 0)'}>
              <path strokeWidth="4" d="M0 0V26" />
              <path strokeWidth="3" d="M-5 5h10M-5 10h10M-5 15h10M-5 20h10" />
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}
const noise = (i: number) => Math.abs(Math.sin(i * 42.62 + 3) * 1237) % 1
function Buildings({ level, scale, fill }: { level: number; scale: number; fill: string }) {
  return (
    <g transform={'translate(0 ' + level + ') scale(' + scale + ')'}>
      {Array.from({ length: Math.ceil(800 / scale / 38) }, (_, i) => {
        const h = 35 + Math.round(noise(i + level) * 14) * 10
        const w = 30 + noise(i) * 26
        return (
          <g key={i} transform={'translate(' + i * 38 + ' ' + -h + ')'} fill={fill}>
            <rect width={w} height={h + 15} />
            <rect x="7" y="-7" width={w / 2} height="10" />
            {i % 4 === 0 && <rect x="10" y="-32" width="2" height="32" />}
            <rect
              x="4"
              y="6"
              width={w - 9}
              height={h - 12}
              fill="url(#windows)"
              opacity={noise(i + 2) * 0.75 + 0.25}
            />
          </g>
        )
      })}
    </g>
  )
}
export function Cityscape() {
  return (
    <svg
      className="city"
      viewBox="0 0 800 740"
      aria-hidden="true"
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#0b192c" />
          <stop offset=".34" stopColor="#183a61" />
          <stop offset=".58" stopColor="#487399" />
          <stop offset=".81" stopColor="#ffa956" />
          <stop offset="1" stopColor="#102d4b" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#ffdc68" />
          <stop offset=".42" stopColor="#ffba57" stopOpacity=".78" />
          <stop offset="1" stopColor="#fc9254" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#fff5a3" />
          <stop offset="1" stopColor="#ffad32" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#245071" />
          <stop offset="1" stopColor="#081627" />
        </linearGradient>
        <pattern id="windows" width="29" height="46" patternUnits="userSpaceOnUse">
          <path
            stroke="#ffdb72"
            strokeWidth="4"
            d="M0 3h6m4 0h5M9 12h6m3 0h6M0 21h5m5 0h5m3 0h6M0 30h5M18 39h6"
          />
          <path stroke="#6995b1" strokeWidth="4" d="M0 12h5M9 30h6M0 39h6" />
        </pattern>
      </defs>
      <rect width="800" height="740" fill="url(#sky)" />
      {Array.from({ length: 92 }, (_, i) => (
        <circle
          key={i}
          cx={noise(i) * 800}
          cy={noise(22 + i) * 370 + 15}
          r={noise(6 + i) * 1.5}
          fill="#ffffff"
          opacity={0.22 + noise(17 + i) * 0.6}
        />
      ))}
      <ellipse cx="535" cy="480" rx="395" ry="292" fill="url(#light)" />
      <circle cx="535" cy="469" r="95" fill="url(#sun)" />
      <g fill="#ffd58d" opacity=".58">
        <path d="M350 447h164l-80 5-84-5M580 410h163l-56-6-44 3zM106 383l129-5 86 5zM493 496l136-7 119 7z" />
      </g>
      <path
        fill="#57637b"
        d="M0 408 110 476 197 450 318 503 390 488 520 520 648 466 690 471 800 404V650H0"
      />
      <path
        fill="#314e6c"
        d="M0 460 113 508 165 487 289 540 359 524 428 557 583 516 634 520 772 457 800 474V650H0"
      />
      <Buildings level={607} scale={0.49} fill="#2c4864" />
      <Buildings level={621} scale={0.7} fill="#1b3652" />
      <g color="#142b44">
        <g transform="translate(689 347) scale(.63)">
          <Tower />
        </g>
        <g transform="translate(433 474) scale(.38)">
          <Tower />
        </g>
      </g>
      <g fill="none" stroke="#142b44" strokeWidth="1.5">
        <path d="M433 474Q572 477 689 347Q745 384 832 335M462 504Q596 504 735 396Q790 421 860 380M405 504Q535 507 642 396M400 526Q519 549 635 433M395 550Q512 571 626 474M745 434Q780 453 824 440M751 474Q795 491 840 472" />
      </g>
      <Buildings level={639} scale={0.54} fill="#0c2036" />
      <path fill="url(#water)" d="M0 638H800V740H0z" />
      {Array.from({ length: 180 }, (_, i) => (
        <rect
          key={i}
          x={noise(i) * 795}
          y={640 + noise(13 + i) * 92}
          width={noise(i + 8) * 40}
          height="2"
          rx="1"
          fill={i % 3 ? '#679dbb' : '#ffc94a'}
          opacity={noise(i + 3) * 0.65}
        />
      ))}
      <g color="#081627">
        <g transform="translate(184 147) scale(1.19)">
          <Tower />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="2.3">
          <path d="M-10 82Q70 137 184 147Q501 401 864 123M-10 130Q39 194 97 239M-10 201Q36 265 81 311M-10 295Q38 351 65 386" />
          {[239, 311, 386].map((y, i) => (
            <path
              key={y}
              d={
                'M' +
                (271 + 16 * i) +
                ' ' +
                y +
                ' Q512 ' +
                (y + 218) +
                ' 825 ' +
                (y + 47) +
                ' M' +
                (97 - 16 * i) +
                ' ' +
                y +
                'Q492 ' +
                (y + 343) +
                ' 851 ' +
                (y + 94)
              }
            />
          ))}
        </g>
      </g>
      <path
        fill="#081627"
        d="M0 558 53 599 99 602 153 643 259 650 329 687 421 708 559 740H0zM800 674 725 704 664 707 601 740H800"
      />
      <g stroke="#122d46" strokeWidth="3" fill="none">
        {[
          [480, 179],
          [518, 158],
          [560, 193],
          [451, 210],
        ].map(([x, y]) => (
          <path
            key={x}
            transform={'translate(' + x + ' ' + y + ')'}
            d="M-10 0Q-4 -1 0 5Q2 -2 12 -4"
          />
        ))}
      </g>
    </svg>
  )
}
