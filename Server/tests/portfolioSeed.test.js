import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyPortfolioOverrides,
  mergePortfolioContent,
} from '../data/mergePortfolioContent.js'

test('portfolio seed fills empty values and preserves existing values', () => {
  const current = {
    identity: { preferredName: 'Existing name', email: '' },
    education: [{ qualification: 'MCA', institution: '' }],
  }
  const seed = {
    identity: { preferredName: 'Seed name', email: 'darshan@example.com' },
    education: [
      { qualification: 'MCA', institution: 'Presidency College' },
      { qualification: 'BCA', institution: 'SDVS College' },
    ],
  }

  assert.deepEqual(mergePortfolioContent(current, seed), {
    identity: { preferredName: 'Existing name', email: 'darshan@example.com' },
    education: [
      { qualification: 'MCA', institution: 'Presidency College' },
      { qualification: 'BCA', institution: 'SDVS College' },
    ],
  })
})

test('portfolio seed merges parallel image arrays by index', () => {
  const current = {
    images: ['Dashboard', ''],
    imagePaths: ['/custom-dashboard.png', ''],
  }
  const seed = {
    images: ['Dashboard', 'Student workspace'],
    imagePaths: ['/dashboard.png', '/student.png'],
  }

  assert.deepEqual(mergePortfolioContent(current, seed), {
    images: ['Dashboard', 'Student workspace'],
    imagePaths: ['/custom-dashboard.png', '/student.png'],
  })
})

test('portfolio seed does not duplicate existing array values', () => {
  assert.deepEqual(
    mergePortfolioContent(['React', 'Python'], ['React', 'Python', 'Node.js']),
    ['React', 'Python', 'Node.js'],
  )
})

test('portfolio form overrides replace specified values and preserve other content', () => {
  const current = {
    identity: { fullName: 'Old name', email: 'old@example.com' },
    education: [{ qualification: 'Old degree' }],
    skills: { frontend: ['Vue'], backend: ['Node.js'] },
    projectDetails: {
      'ligand-workspace': { title: 'Old title', images: ['/workspace.png'] },
      'other-project': { title: 'Keep this project' },
    },
    certifications: [{ name: 'Old certification' }],
  }
  const overrides = {
    identity: { fullName: 'Darshan Ningappa Nandagavi' },
    education: [{ qualification: 'Master of Computer Applications (MCA)' }],
    skills: { frontend: ['React.js'] },
    projectDetails: {
      'ligand-workspace': { title: 'Ligand Work-Space (LMS)' },
    },
    certifications: [{ name: 'Programming in Python' }],
  }

  assert.deepEqual(applyPortfolioOverrides(current, overrides), {
    identity: {
      fullName: 'Darshan Ningappa Nandagavi',
      email: 'old@example.com',
    },
    education: [{ qualification: 'Master of Computer Applications (MCA)' }],
    skills: { frontend: ['React.js'], backend: ['Node.js'] },
    projectDetails: {
      'ligand-workspace': {
        title: 'Ligand Work-Space (LMS)',
        images: ['/workspace.png'],
      },
      'other-project': { title: 'Keep this project' },
    },
    certifications: [{ name: 'Programming in Python' }],
  })
})

test('portfolio form overrides support fields without an existing value', () => {
  assert.deepEqual(
    applyPortfolioOverrides({}, { skills: { cloudStorage: ['Cloudinary'] } }),
    { skills: { cloudStorage: ['Cloudinary'] } },
  )
})
