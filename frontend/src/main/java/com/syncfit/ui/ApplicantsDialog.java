package com.syncfit.ui;

import com.syncfit.data.AppState;
import com.syncfit.model.Applicant;
import com.syncfit.model.ApplicationStatus;
import com.syncfit.model.Job;
import javafx.scene.Node;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.ButtonType;
import javafx.scene.control.Dialog;
import javafx.scene.control.Label;
import javafx.scene.control.ScrollPane;
import javafx.scene.input.Clipboard;
import javafx.scene.input.ClipboardContent;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.VBox;

import java.util.Locale;
import java.util.stream.Collectors;

import static com.syncfit.ui.UiSupport.button;
import static com.syncfit.ui.UiSupport.card;
import static com.syncfit.ui.UiSupport.grow;
import static com.syncfit.ui.UiSupport.label;
import static com.syncfit.ui.UiSupport.page;
import static com.syncfit.ui.UiSupport.row;

final class ApplicantsDialog {
    private ApplicantsDialog() {}

    static void show(Job job, AppState state, Scene scene) {
        Dialog<ButtonType> dialog = new Dialog<>();
        dialog.setTitle("Applicants · " + job.title());
        dialog.setResizable(true);
        dialog.initOwner(scene.getWindow());
        dialog.getDialogPane().getButtonTypes().add(ButtonType.CLOSE);
        dialog.getDialogPane().getStylesheets().addAll(scene.getStylesheets());
        ((Button) dialog.getDialogPane().lookupButton(ButtonType.CLOSE)).getStyleClass().add("outline");
        dialog.getDialogPane().setMinWidth(700);
        dialog.getDialogPane().setMinHeight(560);
        VBox applicants = new VBox(12);
        applicants.setPadding(new javafx.geometry.Insets(8, 2, 8, 2));
        renderApplicants(applicants, job, state);
        ScrollPane scrollPane = new ScrollPane(applicants);
        scrollPane.setFitToWidth(true);
        scrollPane.setPrefViewportHeight(440);
        VBox content = new VBox(14,
            UiSupport.head("APPLICATION REVIEW", job.title(),
                state.applicantsFor(job).size() + " application(s) · deadline " + UiSupport.formatDate(job.deadline())
                    + " · review each profile and choose an outcome", null),
            scrollPane);
        content.setPadding(new javafx.geometry.Insets(12));
        dialog.getDialogPane().setContent(content);
        dialog.showAndWait();
    }

    private static void renderApplicants(VBox container, Job job, AppState state) {
        var rows = state.applicantsFor(job);
        container.getChildren().clear();
        if (rows.isEmpty()) {
            VBox empty = new VBox(8,
                label("No applications yet", "h2"),
                label("Applications for this job will appear here when candidates apply.", "muted"));
            empty.getStyleClass().add("empty-card");
            container.getChildren().add(empty);
        }
        for (Applicant applicant : rows) {
            container.getChildren().add(applicantCard(applicant, state,
                () -> renderApplicants(container, job, state)));
        }
    }

    private static VBox applicantCard(Applicant applicant, AppState state, Runnable refresh) {
        ApplicationStatus status = applicant.status();
        String skills = applicant.candidate().skills().stream().collect(Collectors.joining(", "));
        Button accept = button("Accept applicant", "primary", () -> {
            state.decideApplicant(applicant, ApplicationStatus.ACCEPTED);
            refresh.run();
        });
        Button reject = button("Decline", "outline", () -> {
            state.decideApplicant(applicant, ApplicationStatus.REJECTED);
            refresh.run();
        });
        accept.setDisable(status == ApplicationStatus.ACCEPTED);
        reject.setDisable(status == ApplicationStatus.REJECTED);
        String statusStyle = switch (status) {
            case ACCEPTED -> "status-accepted";
            case REJECTED -> "status-rejected";
            case PENDING -> "status-pending";
        };
        Label statusLabel = label(status.name().toLowerCase(Locale.ROOT), statusStyle);
        HBox actions = row(8, grow(), accept, reject);
        return card(
            row(12, new VBox(4,
                label(applicant.candidate().name(), "h3"),
                label(applicant.candidate().headline(), "muted"),
                label(applicant.candidate().email() + "  ·  Applied " + applicant.appliedAt(), "muted")),
                grow(), statusLabel),
            new VBox(6, label("APPLICATION NOTE", "eyebrow"), label(applicant.coverLetter(), "body-copy")),
            label("Skills  ·  " + (skills.isBlank() ? "Not provided" : skills), "muted"),
            resumeLink(applicant),
            actions);
    }

    private static Node resumeLink(Applicant applicant) {
        if (applicant.resumeUrl().isBlank()) {
            return label("No resume link provided", "muted");
        }
        Button copyLink = new Button("Copy link");
        copyLink.getStyleClass().addAll("button", "outline");
        copyLink.setOnAction(event -> {
            ClipboardContent content = new ClipboardContent();
            content.putString(applicant.resumeUrl());
            copyLink.setText(Clipboard.getSystemClipboard().setContent(content) ? "Copied" : "Copy failed");
        });
        Label url = label(applicant.resumeUrl(), "resume-link");
        url.setMaxWidth(Double.MAX_VALUE);
        VBox linkDetails = new VBox(4, label("RESUME / PORTFOLIO", "eyebrow"), url);
        HBox.setHgrow(linkDetails, Priority.ALWAYS);
        return row(10, linkDetails, copyLink);
    }
}
