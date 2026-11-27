import ProjectDetail from './ProjectDetail'
import { usePortfolio } from '../../context/PortfolioContext'
import { useParams } from 'react-router-dom'

export default function ProjectRoute() {
  const { portfolio } = usePortfolio()
  const { projectSlug } = useParams()
  const project = Object.values(portfolio.projectDetails || {}).find(
    (item) => item.slug === projectSlug,
  )

  if (!project) {
    return <main role="alert">This project could not be found.</main>
  }

  return <ProjectDetail project={project} />
}
