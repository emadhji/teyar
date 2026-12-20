const levels = [
  [0, 14],
  [44, 16],
  [91, 17],
  [138, 21],
  [188, 25],
  [240, 31],
  [288, 41],
  [334, 56],
  [386, 75],
  [438, 99],
]
const arms = [
  [0, 14, 52],
  [64, 17, 93],
  [163, 23, 108],
  [260, 35, 91],
]
export function ElectricityTower() {
  return (
    <svg
      className="pylon"
      viewBox="-145 -20 290 500"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="steel" x2="0.2" y2="1">
          <stop stopColor="#b5ddff" />
          <stop offset=".55" stopColor="#5c97d0" />
          <stop offset="1" stopColor="#305783" />
        </linearGradient>
        <linearGradient id="wire">
          <stop stopColor="#4c98ec" stopOpacity=".8" />
          <stop offset="1" stopColor="#548dec" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="foot">
          <stop stopColor="#ffcd36" stopOpacity=".7" />
          <stop offset="1" stopColor="#f90" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cy="438" rx="146" ry="15" fill="url(#foot)" />
      <g stroke="url(#steel)" strokeWidth="1.25">
        {levels.slice(1).map(([y, w], i) => {
          const [a, b] = levels[i]
          return (
            <g key={y}>
              <path d={`M-${b} ${a}L-${w} ${y} M${b} ${a}L${w} ${y}`} strokeWidth="2" />
              {i < 7 && <path d={`M-${b} ${a}L${w} ${y}H-${w}L${b} ${a}`} />}
            </g>
          )
        })}
        {[1, -1].map((side) => (
          <g key={side} transform={'scale(' + side + ' 1)'}>
            <path d="M0 334L72 438H99L34 386H75L0 334M56 334L34 386L99 438M0 0H14" />
            {arms.map(([y, w, x], i) => (
              <g key={y} transform={'translate(0 ' + y + ')'}>
                <path
                  d={`M${w} 0H${x}L${w} ${i ? -30 : 20}M${w} 0l17 ${i ? -23 : 10}L${w + 23} 0`}
                />
                {i > 0 && (
                  <>
                    <path d={'M' + x + ' 0v34'} stroke="#ffc43d" />
                    {[7, 12, 17, 22, 27].map((v) => (
                      <path key={v} d={`M${x - 4} ${v}h8`} stroke="#ffcc36" strokeWidth="3" />
                    ))}
                  </>
                )}
                <g transform={'translate(' + x + ' ' + (i ? 34 : 0) + ')'}>
                  <g className={side === 1 && i > 0 ? 'short-wire' : undefined}>
                    <path d="M0 0 Q130 35 360 -125" stroke="url(#wire)" />
                    {i > 0 && (
                      <path
                        className="pulse"
                        style={{ animationDelay: -i * 1.6 - side + 's' }}
                        d="M0 0 Q130 35 360 -125"
                        pathLength={100}
                        stroke="#ffdd61"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                </g>
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  )
}
