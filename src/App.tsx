import Act1 from './Act1'
import Act2 from './Act2'

export default function App() {
  return (
    <div className="page">
      <header className="masthead">
        <h1>Pagination Playground — offset vs cursor, and when to virtualize</h1>
        <p className="subtitle">
          Two problems that hit every large, live list — pagination correctness, then rendering
          performance — that you can feel by poking at them.
        </p>
        <span className="sim-note">
          <span className="sim-dot" />
          all data is simulated client-side · no backend
        </span>
      </header>

      <Act1 />
      <Act2 />
    </div>
  )
}
