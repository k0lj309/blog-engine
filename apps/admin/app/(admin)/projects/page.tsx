import { requireUser } from "@/lib/auth";
import { getProjects } from "@/lib/settings";
import { addProject, deleteProject, moveProject, updateProject } from "./actions";
import ProjectForm from "./ProjectForm";

export default async function ProjectsPage() {
  await requireUser();
  const projects = getProjects();

  return (
    <main className="admin-main" style={{ maxWidth: 820 }}>
      <h1>Projects</h1>
      {projects.map((p, i) => (
        <ProjectForm key={p.id} project={p} action={updateProject.bind(null, p.id)} submitLabel="Save">
          <button formAction={moveProject.bind(null, p.id, -1)} className="btn btn-sm" disabled={i === 0} aria-label="Move up">↑</button>
          <button formAction={moveProject.bind(null, p.id, 1)} className="btn btn-sm" disabled={i === projects.length - 1} aria-label="Move down">↓</button>
          <button formAction={deleteProject.bind(null, p.id)} className="btn btn-sm btn-danger">Delete</button>
        </ProjectForm>
      ))}
      <h2>Add project</h2>
      <ProjectForm key={projects.length} action={addProject} submitLabel="Add project" />
    </main>
  );
}
