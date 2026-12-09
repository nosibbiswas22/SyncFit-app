package com.syncfit.data;

import com.syncfit.api.DemoSyncFitApi;
import com.syncfit.model.ApplicationStatus;
import com.syncfit.model.JobDraft;
import com.syncfit.model.ProfileUpdate;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AppStateTest {
    @Test
    void signsUpSavesJobsAppliesAndTracksEmployerDecision() {
        DemoSyncFitApi api = new DemoSyncFitApi();
        AppState employer = new AppState(api);
        employer.signIn(DemoSyncFitApi.DEMO_EMAIL, DemoSyncFitApi.DEMO_PASSWORD);
        var savedJob = employer.jobs().stream().filter(job -> job.id().equals("job-design")).findFirst().orElseThrow();

        assertFalse(employer.isSaved(savedJob));
        employer.toggleSaved(savedJob);
        assertEquals(1, employer.savedJobs().size());
        AppState candidate = new AppState(api);
        candidate.signUp("Jamie Candidate", "jamie@example.com", "SecurePass123");
        assertTrue(candidate.savedJobs().isEmpty());
        employer.toggleSaved(savedJob);
        assertTrue(employer.savedJobs().isEmpty());

        var job = employer.createJob(new JobDraft(
            "QA Intern", "Remote", "Internship", 12, "Negotiable", "10:00 AM – 12:00 PM",
            "2027-01-20", "Testing, Java"));
        assertFalse(job.isExpired(LocalDate.parse("2026-12-08")));
        assertTrue(job.isExpired(LocalDate.parse("2027-01-21")));
        assertThrows(IllegalArgumentException.class,
            () -> employer.apply(job, "I want to work on the role I created.", ""));
        var application = candidate.apply(job,
            "I would like to contribute to the quality of your product and learn from your team.",
            "https://example.com/jamie-resume");

        assertEquals(1, candidate.appliedJobs().size());
        assertEquals(ApplicationStatus.PENDING, candidate.myApplications().get(0).status());
        assertThrows(IllegalArgumentException.class, () -> candidate.apply(job, "Another application note.", ""));

        var reviewed = employer.applicantsFor(job).get(0);
        employer.decideApplicant(reviewed, ApplicationStatus.REJECTED);
        assertEquals(ApplicationStatus.REJECTED, candidate.myApplications().get(0).status());
        assertEquals(application.id(), candidate.myApplications().get(0).id());
        AppState returningCandidate = new AppState(api);
        assertEquals("Jamie Candidate",
            returningCandidate.signIn("JAMIE@example.com", "SecurePass123").fullName());
    }

    @Test
    void validatesCredentialsAndPreventsCrossOwnerApplicantAccess() {
        AppState state = new AppState(new DemoSyncFitApi());
        assertThrows(IllegalArgumentException.class,
            () -> state.signIn(DemoSyncFitApi.DEMO_EMAIL, "incorrect"));
        state.signIn(DemoSyncFitApi.DEMO_EMAIL, DemoSyncFitApi.DEMO_PASSWORD);

        var partnerJob = state.jobs().stream().filter(job -> job.id().equals("job-design")).findFirst().orElseThrow();
        assertThrows(IllegalArgumentException.class, () -> state.applicantsFor(partnerJob));
        assertThrows(IllegalArgumentException.class,
            () -> state.signUp("Jamie Candidate", DemoSyncFitApi.DEMO_EMAIL, "SecurePass123"));
        assertThrows(IllegalArgumentException.class,
            () -> state.signUp("Jamie Candidate", "jamie@example.com", "short"));
    }

    @Test
    void loadsFixtureApplicantsAndPersistsEmployerDecisionsInTheDemoService() {
        AppState state = new AppState(new DemoSyncFitApi());
        state.signIn(DemoSyncFitApi.DEMO_EMAIL, DemoSyncFitApi.DEMO_PASSWORD);
        var frontendJob = state.jobs().stream()
            .filter(job -> job.id().equals("job-frontend")).findFirst().orElseThrow();
        var applicants = state.applicantsFor(frontendJob);

        assertEquals(2, applicants.size());
        assertEquals(ApplicationStatus.PENDING, applicants.get(0).status());
        assertEquals(ApplicationStatus.ACCEPTED,
            state.decideApplicant(applicants.get(0), ApplicationStatus.ACCEPTED).status());
        assertEquals(ApplicationStatus.ACCEPTED, state.applicantsFor(frontendJob).get(0).status());
    }

    @Test
    void updatesProfileThroughTheApi() {
        AppState state = new AppState(new DemoSyncFitApi());
        state.signIn(DemoSyncFitApi.DEMO_EMAIL, DemoSyncFitApi.DEMO_PASSWORD);

        var updated = state.updateProfile(new ProfileUpdate(
            "Nosib Updated", "Product Designer", "DIU", "Design", "Figma, UI/UX", "Product-minded designer."));

        assertEquals("Nosib Updated", updated.fullName());
        assertEquals("Product Designer", updated.professionalTitle());
    }

    @Test
    void rejectsJobsWithPastDeadlines() {
        AppState state = new AppState(new DemoSyncFitApi());
        state.signIn(DemoSyncFitApi.DEMO_EMAIL, DemoSyncFitApi.DEMO_PASSWORD);

        assertThrows(IllegalArgumentException.class, () -> state.createJob(new JobDraft(
            "Expired listing", "Remote", "Part-time", 10, "Negotiable",
            "10:00 AM – 12:00 PM", "2020-01-01", "General")));
    }
}
