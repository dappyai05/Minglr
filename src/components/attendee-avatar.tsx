"use client";

import React, { useState } from "react";
import { Attendee } from "@/types";
import { cn } from "@/lib/utils";

interface AttendeeAvatarProps {
  person: Pick<Attendee, "name" | "initials" | "photoUrl" | "avatarBg" | "avatarText">;
  className?: string;
  roundedClass?: string;
}

export function AttendeeAvatar({
  person,
  className = "w-12 h-12 text-sm",
  roundedClass = "rounded-full",
}: AttendeeAvatarProps) {
  const [imgError, setImgError] = useState(false);

  if (person.photoUrl && !imgError) {
    return (
      <img
        src={person.photoUrl}
        alt={person.name}
        onError={() => setImgError(true)}
        className={cn(
          "object-cover object-top shrink-0 border border-[#DDE5D7]",
          roundedClass,
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        person.avatarBg,
        person.avatarText,
        roundedClass,
        "font-black flex items-center justify-center shrink-0",
        className
      )}
    >
      {person.initials}
    </div>
  );
}
