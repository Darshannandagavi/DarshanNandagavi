import { useState } from 'react'
import { AnimatedDots } from './SvgDecorations'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Skills.css'

export default function Skills({
  isSmartEdit = false,
  onSaveInline,
  onRemoveArrayItem,
}) {
  const { portfolio } = usePortfolio()
  const [addingTo, setAddingTo] = useState('')
  const [newSkill, setNewSkill] = useState('')
  const copy = {
    ...portfolioSectionCopyDefaults.skills,
    ...portfolio.sectionCopy?.skills,
    categoryLabels: {
      ...portfolioSectionCopyDefaults.skills.categoryLabels,
      ...portfolio.sectionCopy?.skills?.categoryLabels,
    },
  }
  const skillCategories = [
    { key: 'languages', skills: portfolio.skills.languages },
    { key: 'frontend', skills: portfolio.skills.frontend },
    { key: 'backend', skills: portfolio.skills.backend },
    { key: 'cloudStorage', skills: portfolio.skills.cloudStorage || [] },
    { key: 'databaseAndStorage', skills: portfolio.skills.databaseAndStorage },
    { key: 'machineLearning', skills: portfolio.skills.machineLearning },
    { key: 'tools', skills: portfolio.skills.tools },
    { key: 'developmentPractices', skills: portfolio.skills.developmentPractices },
    { key: 'softSkills', skills: portfolio.skills.softSkills },
  ].map((category) => ({
    ...category,
    name: copy.categoryLabels[category.key],
  })).filter((category) => category.skills.length > 0)

  return (
    <section
      className="skills-section"
      id="skills"
      aria-labelledby="skills-title"
    >
      <AnimatedDots />

      <div className="skills-background-glow" aria-hidden="true" />

      <div className="skills-container">
        <header className="skills-section-header">
          <p className="skills-section-label">{copy.label}</p>

          <h2 id="skills-title" className="skills-section-title">
            {copy.title}
          </h2>

          <p className="skills-section-description">{copy.description}</p>
        </header>

        <div className="skills-grid">
          {skillCategories.map((category) => (
            <article
              key={category.name}
              className="reveal-stagger-scale skill-category"
            >
              <h3 className="skill-category-name">{category.name}</h3>

              <ul className="skill-list">
                {category.skills.map((skill) => (
                  <li key={skill} className="skill-list-item">
                    <span>{skill}</span>
                    {isSmartEdit && (
                      <button
                        type="button"
                        className="smart-edit-array-remove"
                        aria-label={`Remove ${skill}`}
                        onClick={() =>
                          onRemoveArrayItem('skills', [
                            category.key,
                            category.skills.indexOf(skill),
                          ])
                        }
                      >
                        ×
                      </button>
                    )}
                  </li>
                ))}
                {isSmartEdit && (
                  <li className="skill-list-item smart-edit-add-skill">
                    {addingTo === category.name ? (
                      <input
                        aria-label={`Add skill to ${category.name}`}
                        autoFocus
                        value={newSkill}
                        onChange={(event) => setNewSkill(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            setAddingTo('')
                            setNewSkill('')
                          }
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            const skill = newSkill.trim()
                            if (!skill || category.skills.includes(skill)) return
                            onSaveInline(
                              'skills',
                              [category.key],
                              [...category.skills, skill],
                              `${skill} added`,
                            )
                            setAddingTo('')
                            setNewSkill('')
                          }
                        }}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingTo(category.name)}
                      >
                        + Add Skill
                      </button>
                    )}
                  </li>
                )}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}