import React from "react";
import ProjectCard from "../components/ProjectCard/ProjectCard";
import { pageTitleClass } from "../components/ui";
import { projects } from "../data/projects";
import { useDocumentTitle, withSiteName } from "../hooks/useDocumentTitle";

const ProjectsPage: React.FC = () => {
  useDocumentTitle(
    {
      title: withSiteName("Projects"),
      description:
        "Projects by Chigozirim Eke: a policy impact tool for immigration consultants, an AI trading app, a healthcare provider search app and this serverless site.",
      type: "website",
    }
  );

  return (
    <section aria-labelledby="projects-page-title">
      <h1 id="projects-page-title" className={`${pageTitleClass} mb-6`}>
        Projects
      </h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.map((project) => (
          <ProjectCard key={project.name} project={project} />
        ))}
      </div>
    </section>
  );
};

export default ProjectsPage;
