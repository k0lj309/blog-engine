import { readContentJson } from "./content";

export type Project = {
  name: string;
  desc: string;
  tags: string[];
  status: "Live" | "WIP";
  private?: boolean;
  github?: string;
};

export const projects: Project[] = readContentJson<Project[]>("projects.json", []);
