"use client";
import Link from "next/link";
import { Globe2, Sparkles } from "lucide-react";
import type { Developer } from "@/lib/types";
import { Avatar } from "./brand";
import { ConnectButton, SaveButton } from "./actions";

export function DeveloperCard({
  developer,
  score,
}: {
  developer: Developer;
  score?: number;
}) {
  return (
    <article className="developer-card">
      <div className="developer-card-cover cover-violet">
        <span className="cover-code">{developer.roles.join(" · ")}</span>
      </div>
      <div className="developer-card-body">
        <Avatar name={developer.name} src={developer.avatarUrl} size={46} />
        <SaveButton id={developer.id} />
        <h3>{developer.name}</h3>
        <p className="developer-card-headline">{developer.headline}</p>
        <div className="developer-location">
          <Globe2 size={11} />
          {developer.location}
        </div>
        <div className="card-availability">
          <span className="online-dot" />
          {developer.availability} · {developer.hoursPerWeek}h/week
        </div>
        <div className="tag-row">
          {developer.skills.slice(0, 3).map((skill) => (
            <span key={skill.name}>{skill.name}</span>
          ))}
        </div>
        <div className="developer-card-bottom">
          {score !== undefined ? (
            <span>
              <Sparkles size={11} /> {score}% match
            </span>
          ) : (
            <span>{developer.experience} yrs experience</span>
          )}
          <Link
            href={`/u/${developer.username}`}
            className="developer-card-bottom-link"
          >
            View profile
          </Link>
          <ConnectButton username={developer.username} />
        </div>
      </div>
    </article>
  );
}
