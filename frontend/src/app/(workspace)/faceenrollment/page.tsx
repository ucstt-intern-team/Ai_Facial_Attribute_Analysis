"use client";

import FaceEnrollment from "../_components/face-enrollment";
import { useWorkspacePage } from "../_components/workspace-page-context";

export default function FaceEnrollmentPage() {
  const { faceEnrolledAt, onFaceEnrolled } = useWorkspacePage();

  return (
    <FaceEnrollment
      enrolledAt={faceEnrolledAt}
      onEnrolled={onFaceEnrolled}
    />
  );
}
