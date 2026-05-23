// Server-only authorization helpers shared by instructor/admin server functions.
// This file is *.server.ts so the bundler refuses any client-side import.

export async function hasRole(supabase: any, userId: string, roles: string[]): Promise<boolean> {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", roles)
    .limit(1);
  return !!(data && data.length);
}

export async function assertCourseOwner(supabase: any, userId: string, courseId: string) {
  const { data } = await supabase
    .from("courses")
    .select("instructor_id")
    .eq("id", courseId)
    .maybeSingle();
  if (data && data.instructor_id === userId) return;
  if (await hasRole(supabase, userId, ["admin"])) return;
  throw new Error("Forbidden");
}

export async function assertSectionOwner(supabase: any, userId: string, sectionId: string) {
  const { data } = await supabase
    .from("course_sections")
    .select("course_id")
    .eq("id", sectionId)
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
  await assertCourseOwner(supabase, userId, data.course_id);
}

export async function assertLessonOwner(supabase: any, userId: string, lessonId: string) {
  const { data } = await supabase
    .from("lessons")
    .select("course_id")
    .eq("id", lessonId)
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
  await assertCourseOwner(supabase, userId, data.course_id);
}

export async function assertAssignmentOwner(supabase: any, userId: string, assignmentId: string) {
  const { data } = await supabase
    .from("assignments")
    .select("course_id")
    .eq("id", assignmentId)
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
  await assertCourseOwner(supabase, userId, data.course_id);
}

export async function assertSubmissionGradeable(supabase: any, userId: string, submissionId: string) {
  const { data } = await supabase
    .from("assignment_submissions")
    .select("assignment_id")
    .eq("id", submissionId)
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
  await assertAssignmentOwner(supabase, userId, data.assignment_id);
}

export async function assertLiveClassOwner(supabase: any, userId: string, liveClassId: string) {
  const { data } = await supabase
    .from("live_classes")
    .select("instructor_id, course_id")
    .eq("id", liveClassId)
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
  if (data.instructor_id === userId) return;
  if (data.course_id) {
    const { data: c } = await supabase
      .from("courses")
      .select("instructor_id")
      .eq("id", data.course_id)
      .maybeSingle();
    if (c && c.instructor_id === userId) return;
  }
  if (await hasRole(supabase, userId, ["admin"])) return;
  throw new Error("Forbidden");
}

export async function assertDiscussionModerator(supabase: any, userId: string, discussionId: string) {
  const { data } = await supabase
    .from("discussions")
    .select("course_id")
    .eq("id", discussionId)
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
  // Allow course instructor, admin, or moderator
  if (await hasRole(supabase, userId, ["admin", "moderator"])) return;
  await assertCourseOwner(supabase, userId, data.course_id);
}
