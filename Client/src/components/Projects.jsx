import { useState } from 'react'
import { FiArrowUpRight } from "react-icons/fi";
import { useRouteTransition } from '../context/RouteTransitionContext'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import LiquidImage from './LiquidImage'
import "../Styles/Projects.css";

export default function Projects({
  isSmartEdit = false,
  onEditProject,
  onReorderProjects,
}) {
  const { navigateWithCurtain } = useRouteTransition();
  const [addingStackTo, setAddingStackTo] = useState('')
  const [newTechnology, setNewTechnology] = useState('')
  const { portfolio } = usePortfolio()
  const copy = {
    ...portfolioSectionCopyDefaults.projects,
    ...portfolio.sectionCopy?.projects,
    categoryDescriptions: {
      ...portfolioSectionCopyDefaults.projects.categoryDescriptions,
      ...portfolio.sectionCopy?.projects?.categoryDescriptions,
    },
  }
  const projects = Object.entries(portfolio.projectDetails || {})
    .map(([key, project], index) => ({
      key,
      project,
      index,
      order: Number.isSafeInteger(project.order) ? project.order : index,
    }))
    .sort((left, right) => left.order - right.order || left.index - right.index)
    .map(({ key, project }) => ({ key, ...project }))
  const categories = [...new Set(projects.map((project) => project.category))]
  const projectGroups = categories.map((category, index) => ({
    number: String(index + 1).padStart(2, '0'),
    title: category,
    description:
      copy.categoryDescriptions[category] ||
      copy.defaultCategoryDescription,
    projects: projects
      .filter((project) => project.category === category)
      .map((project) => ({
        projectKey: project.key,
        project,
        path: `/projects/${project.slug}`,
        image: project.imagePaths?.[0],
        imageAlt: project.title,
      })),
  }))

  const totalProjects = projectGroups.reduce(
    (total, group) => total + group.projects.length,
    0,
  );

  const openProject = (path) => {
    navigateWithCurtain(path);
  };

  const handleCardKeyDown = (event, path) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openProject(path);
    }
  };

  const handleProjectDrop = (event, targetKey, targetCategory) => {
    if (!isSmartEdit) return

    event.preventDefault()
    event.stopPropagation()
    const sourceKey = event.dataTransfer.getData('text/plain')
    if (!sourceKey || sourceKey === targetKey) return

    const targetBounds = targetKey
      ? event.currentTarget.getBoundingClientRect()
      : null
    const insertAfter =
      targetBounds && event.clientY > targetBounds.top + targetBounds.height / 2

    onReorderProjects(sourceKey, targetKey, targetCategory, insertAfter)
  }

  return (
    <section
      className="portfolio-projects-section"
      id="projects"
      aria-labelledby="portfolio-projects-title"
    >
      <div className="portfolio-projects-container">
        <header className="portfolio-projects-introduction">
          <p className="portfolio-projects-label">{copy.label}</p>

          <h2 id="portfolio-projects-title">
            {copy.title}
          </h2>

          <div className="portfolio-projects-summary">
            <p>{copy.description}</p>

            <strong>{totalProjects} Projects</strong>
          </div>
        </header>

        {projectGroups.map((group) => (
          <section
            className={`portfolio-project-group ${
              group.number === "01" ? "portfolio-client-project-group" : ""
            }`}
            key={group.title}
            aria-labelledby={`portfolio-project-group-${group.number}`}
            onDragOver={isSmartEdit ? (event) => event.preventDefault() : undefined}
            onDrop={isSmartEdit ? (event) => handleProjectDrop(event, null, group.title) : undefined}
          >
            <header className="portfolio-project-group-header">
              <span>{group.number}</span>

              <div>
                <h3 id={`portfolio-project-group-${group.number}`}>
                  {group.title}
                </h3>

                <p>{group.description}</p>
              </div>
            </header>

            <div className="portfolio-projects-grid">
              {group.projects.map(
                ({ project, projectKey, path, image, imageAlt }, index) => (
                  <article
                    key={project.title}
                    className={`portfolio-project-card ${
                      image ? "portfolio-project-card-with-image" : ""
                    }`}
                    role={isSmartEdit ? undefined : 'link'}
                    tabIndex={isSmartEdit ? undefined : 0}
                    aria-label={isSmartEdit ? undefined : `View ${project.title} project`}
                    data-smart-edit-section={isSmartEdit ? 'projectDetails' : undefined}
                    data-smart-edit-path={isSmartEdit ? `${projectKey}.imagePaths.0` : undefined}
                    onClick={isSmartEdit ? undefined : () => openProject(path)}
                    onKeyDown={isSmartEdit ? undefined : (event) => handleCardKeyDown(event, path)}
                    draggable={isSmartEdit}
                    onDragStart={isSmartEdit ? (event) => {
                      event.dataTransfer.setData('text/plain', projectKey)
                      event.dataTransfer.effectAllowed = 'move'
                    } : undefined}
                    onDragOver={isSmartEdit ? (event) => event.preventDefault() : undefined}
                    onDrop={isSmartEdit ? (event) =>
                      handleProjectDrop(event, projectKey, project.category) : undefined}
                  >
                    {image && (
                      <figure className="portfolio-project-card-image">
                        {isSmartEdit ? (
                          <img
                            src={image}
                            alt={imageAlt}
                            loading="lazy"
                            data-smart-edit-section="projectDetails"
                            data-smart-edit-path={`${projectKey}.imagePaths.0`}
                            onError={(event) => {
                              event.currentTarget
                                .closest(".portfolio-project-card-image")
                                ?.classList.add(
                                  "portfolio-project-image-unavailable",
                                );
                            }}
                          />
                        ) : (
                          <LiquidImage
                            src={image}
                            alt={imageAlt}
                            onError={(event) => {
                              event.currentTarget
                                .closest(".portfolio-project-card-image")
                                ?.classList.add(
                                  "portfolio-project-image-unavailable",
                                );
                            }}
                          />
                        )}

                        <figcaption>{project.category}</figcaption>
                      </figure>
                    )}
                    {!image && isSmartEdit && (
                      <div
                        className="smart-edit-image-drop-target smart-edit-project-image-drop"
                        data-smart-edit-section="projectDetails"
                        data-smart-edit-path={`${projectKey}.imagePaths.0`}
                      >
                        Drop or paste project image
                      </div>
                    )}

                    {!isSmartEdit && (
                      <button
                        type="button"
                        className="portfolio-project-open-button"
                        aria-label={`Open ${project.title}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          openProject(path);
                        }}
                      >
                        <FiArrowUpRight aria-hidden="true" />
                      </button>
                    )}

                    <span
                      className="portfolio-project-card-number"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="portfolio-project-card-content">
                      <p>{project.subtitle}</p>

                      <h4>{project.title}</h4>

                      <span>{project.overview}</span>
                    </div>

                    {isSmartEdit && (
                      <>
                        <button
                          type="button"
                          className="admin-button admin-button-primary"
                          onClick={(event) => {
                            event.stopPropagation()
                            onEditProject(projectKey)
                          }}
                        >
                          Edit full project details
                        </button>
                        <small className="smart-edit-project-drag-hint">
                          Drag to reorder or move to another category
                        </small>
                      </>
                    )}

                    <ul
                      className="portfolio-project-technologies"
                      aria-label={`${project.title} technologies`}
                    >
                      {(isSmartEdit ? project.stack : project.stack.slice(0, 5)).map((technology, technologyIndex) => (
                        <li key={`${technology}-${technologyIndex}`}>
                          <span>{technology}</span>
                          {isSmartEdit && (
                            <button
                              type="button"
                              className="smart-edit-array-remove"
                              aria-label={`Remove ${technology} from ${project.title}`}
                              onClick={(event) => {
                                event.stopPropagation()
                                onRemoveArrayItem('projectDetails', [
                                  projectKey,
                                  'stack',
                                  technologyIndex,
                                ])
                              }}
                            >
                              ×
                            </button>
                          )}
                        </li>
                      ))}
                      {isSmartEdit && (
                        <li className="smart-edit-project-add-tech">
                          {addingStackTo === projectKey ? (
                            <input
                              aria-label={`Add technology to ${project.title}`}
                              autoFocus
                              value={newTechnology}
                              onChange={(event) => setNewTechnology(event.target.value)}
                              onClick={(event) => event.stopPropagation()}
                              onKeyDown={(event) => {
                                if (event.key === 'Escape') {
                                  setAddingStackTo('')
                                  setNewTechnology('')
                                } else if (event.key === 'Enter') {
                                  event.preventDefault()
                                  event.stopPropagation()
                                  const technology = newTechnology.trim()
                                  if (!technology || project.stack.includes(technology)) return
                                  onSaveInline(
                                    'projectDetails',
                                    [projectKey, 'stack'],
                                    [...project.stack, technology],
                                    `${technology} added`,
                                  )
                                  setAddingStackTo('')
                                  setNewTechnology('')
                                }
                              }}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                setAddingStackTo(projectKey)
                              }}
                            >
                              + Add Skill
                            </button>
                          )}
                        </li>
                      )}
                    </ul>
                  </article>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
