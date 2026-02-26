import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ProjectsList from './pages/ProjectsList'
import ProjectView from './pages/ProjectView'
import EntryView from './pages/EntryView'
import Settings from './pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<ProjectsList />} />
        <Route path="/projects/:projectId" element={<ProjectView />} />
        <Route path="/projects/:projectId/entries/:entryId" element={<EntryView />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </BrowserRouter>
  )
}
