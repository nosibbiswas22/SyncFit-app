package com.syncfit.ui;

import com.syncfit.data.AppState;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.control.Hyperlink;
import javafx.scene.control.Label;
import javafx.scene.control.PasswordField;
import javafx.scene.control.TextField;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.StackPane;
import javafx.scene.layout.VBox;

import static com.syncfit.ui.UiSupport.button;
import static com.syncfit.ui.UiSupport.image;
import static com.syncfit.ui.UiSupport.label;

public final class LoginView {
    private LoginView() {}

    public static HBox create(AppState state, Runnable onAuthenticated) {
        VBox story = new VBox(22);
        story.getStyleClass().add("story");
        story.setPadding(new Insets(64));
        story.setAlignment(Pos.CENTER_LEFT);
        javafx.scene.image.ImageView emblem = new javafx.scene.image.ImageView(image("/assets/syncfit-emblem.png"));
        emblem.setFitHeight(76);
        emblem.setPreserveRatio(true);
        Label title = label("Work that fits\nyour life.", "story-title");
        VBox featureList = new VBox(12,
            feature("01", "Discover flexible roles matched to your skills"),
            feature("02", "Save opportunities and track applications"),
            feature("03", "Post jobs and review applicants in the same account"));
        story.getChildren().addAll(emblem, title,
            label("Find your next opportunity or build a team. SyncFit gives you both in one workspace.", "story-sub"),
            featureList,
            label("© 2026 SyncFit · Connected workspace", "story-foot"));

        boolean[] signingUp = {false};
        Label formTitle = label("Welcome back", "h1");
        Label formSubtitle = label("Sign in to pick up where you left off.", "muted");
        TextField fullName = new TextField();
        fullName.setPromptText("Your full name");
        VBox fullNameField = field("Full name", fullName);
        fullNameField.setVisible(false);
        fullNameField.setManaged(false);
        TextField email = new TextField();
        email.setPromptText("you@example.com");
        PasswordField password = new PasswordField();
        password.setPromptText("At least 8 characters");
        PasswordField confirmPassword = new PasswordField();
        confirmPassword.setPromptText("Enter your password again");
        VBox confirmPasswordField = field("Confirm password", confirmPassword);
        confirmPasswordField.setVisible(false);
        confirmPasswordField.setManaged(false);
        Label error = label("", "error");
        javafx.scene.control.Button submit = button("Sign in", "primary", () -> {});
        submit.setMaxWidth(Double.MAX_VALUE);
        Hyperlink switchMode = new Hyperlink("New to SyncFit? Create an account");

        submit.setOnAction(event -> {
            error.setText("");
            submit.setDisable(true);
            try {
                if (signingUp[0]) {
                    if (!password.getText().equals(confirmPassword.getText())) {
                        throw new IllegalArgumentException("The passwords do not match.");
                    }
                    state.signUp(fullName.getText(), email.getText(), password.getText());
                } else {
                    state.signIn(email.getText(), password.getText());
                }
                onAuthenticated.run();
            } catch (IllegalArgumentException exception) {
                error.setText(exception.getMessage());
            } finally {
                submit.setDisable(false);
            }
        });

        switchMode.setOnAction(event -> {
            signingUp[0] = !signingUp[0];
            error.setText("");
            formTitle.setText(signingUp[0] ? "Create your account" : "Welcome back");
            formSubtitle.setText(signingUp[0]
                ? "One account lets you find work and post jobs."
                : "Sign in to pick up where you left off.");
            submit.setText(signingUp[0] ? "Create account" : "Sign in");
            switchMode.setText(signingUp[0]
                ? "Already have an account? Sign in"
                : "New to SyncFit? Create an account");
            fullNameField.setVisible(signingUp[0]);
            fullNameField.setManaged(signingUp[0]);
            confirmPasswordField.setVisible(signingUp[0]);
            confirmPasswordField.setManaged(signingUp[0]);
        });

        VBox form = new VBox(14,
            label("SYNCFIT ACCOUNT", "eyebrow"),
            formTitle,
            formSubtitle,
            fullNameField,
            field("Email address", email),
            field("Password", password),
            confirmPasswordField,
            error,
            submit,
            switchMode,
            label("Your account and activity are synced with the SyncFit backend.", "muted"));
        form.setMaxWidth(400);
        form.getStyleClass().add("auth-card");
        StackPane right = new StackPane(form);
        right.getStyleClass().add("login-right");
        right.setPadding(new Insets(48));
        HBox.setHgrow(story, Priority.ALWAYS);
        HBox.setHgrow(right, Priority.ALWAYS);
        story.setPrefWidth(620);
        right.setPrefWidth(660);
        return new HBox(story, right);
    }

    private static VBox field(String name, javafx.scene.control.TextInputControl input) {
        return new VBox(6, label(name, "field"), input);
    }

    private static HBox feature(String number, String text) {
        Label index = label(number, "feature-number");
        index.setMinWidth(32);
        return new HBox(12, index, label(text, "feature-text"));
    }
}
