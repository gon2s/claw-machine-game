import React from 'react'

export function BootSplash({ skip }: { skip: () => void }) {
  return (
    <button className="bootSplash" type="button" onClick={skip} aria-label="인형뽑기 대탈출 타이틀로">
      <svg viewBox="0 0 64 58" shapeRendering="crispEdges" aria-hidden="true">
        <g fill="#ffce56">
          <path d="M6 30h2v4h3v2H8v4H6v-4H3v-2h3zM55 16h2v4h4v2h-4v4h-2v-4h-4v-2h4z" />
          <path d="M30 28h4v5h3v4h7v4h-3v3h-3v8h-4v-3h-4v3h-4v-8h-3v-3h-3v-4h7v-4h3z" />
        </g>
        <path fill="#ffeeb5" d="M30 29h3v6h-3v4h-7v-2h5v-4h2z" />
        <path fill="#4b3151" d="M29 39h2v4h-2zm5 0h2v4h-2z" />
        <g className="bootClaw">
          <path fill="#6784b7" d="M28 0h8v12h-8zM22 17h20v6H22z" />
          <path
            fill="#bfeafa"
            d="M29 0h3v11h-3zM20 20h7v5h-5v4h-4v13h3v4h3v4h-6v-4h-4V27h3v-4h3zM44 20h-7v5h5v4h4v13h-3v4h-3v4h6v-4h4V27h-3v-4h-3z"
          />
          <path fill="#f5803c" d="M22 9h20v3h3v8h-3v3H22v-3h-3v-8h3z" />
          <path fill="#ffdb70" d="M22 10h20v3h2v5H20v-5h2z" />
          <path fill="#253457" d="M27 13h10v6H27z" />
          <path fill="#84ffdb" d="M29 14h6v3h-6z" />
        </g>
      </svg>
      <span className="platformSign" aria-hidden="true" />
    </button>
  )
}

export function NightPlatform() {
  return (
    <>
      <div className="lastTrain" aria-hidden="true" />
      <div className="rescueRig" aria-hidden="true" />
      <h1 className="platformSign">
        <span className="reader">인형뽑기 대탈출</span>
      </h1>
    </>
  )
}
