import { Link } from 'react-router-dom'
import { logo } from '../assets'

export default function Brand({ compact = false }) {
  return (
    <Link className="brand" to="/" aria-label="KDAI Lab - Home">
      <span className="brand__mark">
        <img src={logo} alt="" />
      </span>
      {!compact && (
        <span>
          <strong>KDAI Lab</strong>
          <small>Knowledge Discovery and Data-Centric AI</small>
        </span>
      )}
    </Link>
  )
}
