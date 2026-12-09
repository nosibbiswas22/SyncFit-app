package com.syncfit.ui;

import com.syncfit.data.AppState;
import com.syncfit.model.Applicant;
import com.syncfit.model.ApplicationStatus;
import com.syncfit.model.Job;
import javafx.scene.Node;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.VBox;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static com.syncfit.ui.UiSupport.button;
import static com.syncfit.ui.UiSupport.card;
import static com.syncfit.ui.UiSupport.grow;
import static com.syncfit.ui.UiSupport.head;
import static com.syncfit.ui.UiSupport.label;
import static com.syncfit.ui.UiSupport.logo;
import static com.syncfit.ui.UiSupport.page;
import static com.syncfit.ui.UiSupport.row;

public final class OverviewView {
    private final AppState state;
    private final Runnable onFindJobs;
    private final Runnable onSavedJobs;
    private final Runnable onPostJobs;

    public OverviewView(AppState state, Runnable onFindJobs, Runnable onSavedJobs, Runnable onPostJobs) {
        this.state = state;
        this.onFindJobs = onFindJobs;
        this.onSavedJobs = onSavedJobs;
        this.onPostJobs = onPostJobs;
    }

    public Node create() {
        String firstName = state.user().fullName().split("\\s+")[0];
        HBox stats = new HBox(16,
            stat("Applications", String.valueOf(state.appliedCount())),
            stat("Saved jobs", String.valueOf(state.savedCount())),
            stat("Your job posts", String.valueOf(state.myPosts().size())));

        VBox applications = card(row(8, label("Recent applications", "h2"), grow(),
            button("Find jobs", "outline", onFindJobs)));
        if (state.myApplications().isEmpty()) {
            applications.getChildren().add(new VBox(6,
                label("Nothing submitted yet", "strong"),
                label("When you apply for a role, you can follow its status here.", "muted")));
        }
        for (Applicant application : state.myApplications()) {
            Optional<Job> job = state.jobs().stream()
                .filter(row -> row.id().equals(application.jobId())).findFirst();
            if (job.isPresent()) {
                applications.getChildren().add(row(12, logo(job.get().company()),
                    new VBox(label(job.get().title(), "strong"),
                        label(job.get().company() + " · Apply by " + UiSupport.formatDate(job.get().deadline()), "muted")),
                    grow(), label(statusText(application.status()), statusStyle(application.status()))));
            }
        }

        VBox recommendations = card(row(8, label("Recommended for you", "h2"), grow(),
            button("Saved jobs", "outline", onSavedJobs)));
        state.jobs().stream()
            .filter(job -> !job.ownerId().equals(state.user().id()))
            .filter(job -> !job.isExpired(LocalDate.now()))
            .filter(job -> !state.hasApplied(job))
            .limit(3)
            .forEach(job -> recommendations.getChildren().add(row(12, logo(job.company()),
                new VBox(label(job.title(), "strong"),
                    label(job.company() + " · " + job.mode(), "muted"),
                    label("Apply by " + UiSupport.formatDate(job.deadline()), "row-hint")),
                grow(), label(job.pay() + " / month", "pill"))));

        return page(
            head("YOUR WORKSPACE", greeting() + ", " + firstName,
                "Find flexible work and manage your opportunities from one place.",
                button("Explore jobs", "primary", onFindJobs)),
            stats,
            row(10, button("Browse jobs", "primary", onFindJobs),
                button("View saved jobs", "outline", onSavedJobs),
                button("Post a job", "outline", onPostJobs)),
            applications,
            recommendations);
    }

    private Node stat(String title, String value) {
        VBox tile = card(label(title, "muted"), label(value, "stat"));
        HBox.setHgrow(tile, Priority.ALWAYS);
        tile.setMaxWidth(Double.MAX_VALUE);
        return tile;
    }

    private static String statusStyle(ApplicationStatus status) {
        return switch (status) {
            case ACCEPTED -> "status-accepted";
            case REJECTED -> "status-rejected";
            case PENDING -> "status-pending";
        };
    }

    private static String statusText(ApplicationStatus status) {
        String text = status.name().toLowerCase(java.util.Locale.ROOT);
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    private static String greeting() {
        int hour = LocalTime.now().getHour();
        if (hour < 12) {
            return "Good morning";
        }
        return hour < 18 ? "Good afternoon" : "Good evening";
    }
}
