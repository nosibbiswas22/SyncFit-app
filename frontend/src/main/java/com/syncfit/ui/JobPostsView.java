package com.syncfit.ui;

import com.syncfit.data.AppState;
import com.syncfit.model.JobDraft;
import com.syncfit.model.Job;
import javafx.collections.FXCollections;
import javafx.scene.Node;
import javafx.scene.Scene;
import javafx.scene.Cursor;
import javafx.scene.control.ButtonBar;
import javafx.scene.control.ButtonType;
import javafx.scene.control.ComboBox;
import javafx.scene.control.DateCell;
import javafx.scene.control.DatePicker;
import javafx.scene.control.Dialog;
import javafx.scene.control.Label;
import javafx.scene.control.TextField;
import javafx.scene.layout.GridPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.VBox;

import java.time.LocalTime;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import static com.syncfit.ui.UiSupport.button;
import static com.syncfit.ui.UiSupport.grow;
import static com.syncfit.ui.UiSupport.head;
import static com.syncfit.ui.UiSupport.label;
import static com.syncfit.ui.UiSupport.logo;
import static com.syncfit.ui.UiSupport.page;
import static com.syncfit.ui.UiSupport.row;
import static com.syncfit.ui.UiSupport.toast;

public final class JobPostsView {
    private final AppState state;
    private final Scene scene;
    private final Runnable onChanged;

    public JobPostsView(AppState state, Scene scene, Runnable onChanged) {
        this.state = state;
        this.scene = scene;
        this.onChanged = onChanged;
    }

    public Node create() {
        VBox posts = new VBox(12);
        var jobs = state.myPosts();
        if (jobs.isEmpty()) {
            VBox empty = new VBox(10,
                label("Your employer workspace is ready.", "h2"),
                label("Publish your first role to start receiving applications.", "muted"),
                button("Create your first job", "primary", this::createJob));
            empty.getStyleClass().add("empty-card");
            posts.getChildren().add(empty);
        }
        for (Job job : jobs) {
            int applicantCount = state.applicantsFor(job).size();
            boolean expired = job.isExpired(LocalDate.now());
            HBox post = row(14,
                logo(job.company()),
                new VBox(label(job.title(), "h3"),
                    label(job.type() + " · " + job.mode() + " · " + job.hours() + " hrs/week", "muted"),
                    label((expired ? "Closed · " : "Apply by · ") + UiSupport.formatDate(job.deadline()), "row-hint"),
                    label("Select to review applications", "row-hint")),
                grow(),
                new VBox(label(String.valueOf(applicantCount), "strong"), label("applications", "muted")),
                label(expired ? "Closed" : "Active", expired ? "status-rejected" : "status-accepted"));
            post.getStyleClass().add("job-row");
            post.setCursor(Cursor.HAND);
            post.setOnMouseClicked(event -> ApplicantsDialog.show(job, state, scene));
            posts.getChildren().add(post);
        }
        return page(head("YOUR JOB POSTS", "Manage your jobs",
            jobs.size() + " listing(s) · select a job to review applicants.",
            button("＋ Create a job", "primary", this::createJob)),
            posts);
    }

    private void createJob() {
        Dialog<ButtonType> dialog = new Dialog<>();
        dialog.setTitle("Create a job listing");
        dialog.setResizable(true);
        dialog.initOwner(scene.getWindow());
        ButtonType publish = new ButtonType("Publish job", ButtonBar.ButtonData.OK_DONE);
        dialog.getDialogPane().getButtonTypes().addAll(ButtonType.CANCEL, publish);
        dialog.getDialogPane().getStylesheets().addAll(scene.getStylesheets());
        ((javafx.scene.control.Button) dialog.getDialogPane().lookupButton(publish)).getStyleClass().add("primary");
        ((javafx.scene.control.Button) dialog.getDialogPane().lookupButton(ButtonType.CANCEL)).getStyleClass().add("outline");
        TextField title = new TextField();
        TextField hours = new TextField();
        TextField pay = new TextField();
        TextField skills = new TextField();
        TextField start = new TextField("16:00");
        TextField end = new TextField("18:00");
        DatePicker deadline = new DatePicker(LocalDate.now().plusDays(30));
        deadline.setEditable(false);
        LocalDate today = LocalDate.now();
        deadline.setDayCellFactory(picker -> new DateCell() {
            @Override
            public void updateItem(LocalDate date, boolean empty) {
                super.updateItem(date, empty);
                setDisable(empty || date.isBefore(today));
            }
        });
        title.setPromptText("e.g. Frontend Developer Intern");
        hours.setPromptText("15");
        pay.setPromptText("৳ 8k–12k");
        skills.setPromptText("JavaScript, React, CSS");
        ComboBox<String> type = new ComboBox<>(FXCollections.observableArrayList("Part-time", "Internship", "Full-time"));
        ComboBox<String> mode = new ComboBox<>(FXCollections.observableArrayList("Remote", "Hybrid", "On-site"));
        type.getSelectionModel().selectFirst();
        mode.getSelectionModel().selectFirst();
        Label error = label("", "error");
        GridPane fields = new GridPane();
        fields.setHgap(12);
        fields.setVgap(10);
        Object[][] inputs = {
            {"Job title", title}, {"Work type", type}, {"Work mode", mode}, {"Hours per week", hours},
            {"Start (HH:mm)", start}, {"End (HH:mm)", end}, {"Monthly pay", pay},
            {"Application deadline", deadline}, {"Skills", skills}
        };
        for (int i = 0; i < inputs.length; i++) {
            fields.add(label((String) inputs[i][0], "field"), i % 2 * 2, i / 2);
            fields.add((Node) inputs[i][1], i % 2 * 2 + 1, i / 2);
        }
        dialog.getDialogPane().setContent(new VBox(10, fields, error));
        dialog.getDialogPane().lookupButton(publish).addEventFilter(javafx.event.ActionEvent.ACTION, event -> {
            try {
                if (title.getText().isBlank()) {
                    throw new IllegalArgumentException("Job title is required.");
                }
                int weeklyHours = Integer.parseInt(hours.getText().trim());
                if (weeklyHours < 1 || weeklyHours > 40) {
                    throw new IllegalArgumentException("Hours must be 1–40.");
                }
                LocalTime startTime = LocalTime.parse(start.getText().trim());
                LocalTime endTime = LocalTime.parse(end.getText().trim());
                if (!endTime.isAfter(startTime)) {
                    throw new IllegalArgumentException("End time must be after start time.");
                }
                DateTimeFormatter format = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
                JobDraft draft = new JobDraft(title.getText().trim(), mode.getValue(), type.getValue(), weeklyHours,
                    pay.getText().isBlank() ? "Negotiable" : pay.getText(),
                    startTime.format(format) + " – " + endTime.format(format),
                    deadline.getValue() == null ? "" : deadline.getValue().toString(),
                    skills.getText().isBlank() ? "General" : skills.getText());
                state.createJob(draft);
            } catch (NumberFormatException exception) {
                error.setText("Enter hours as a number.");
                event.consume();
            } catch (java.time.format.DateTimeParseException exception) {
                error.setText("Use 24-hour time like 16:00.");
                event.consume();
            } catch (IllegalArgumentException exception) {
                error.setText(exception.getMessage());
                event.consume();
            }
        });
        dialog.showAndWait().filter(button -> button == publish).ifPresent(button -> {
            toast(scene, "Job posted successfully.");
            onChanged.run();
        });
    }
}
