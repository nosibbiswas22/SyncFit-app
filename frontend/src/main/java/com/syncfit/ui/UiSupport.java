package com.syncfit.ui;

import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Node;
import javafx.scene.control.Alert;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.image.Image;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.VBox;
import javafx.scene.Scene;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Objects;

final class UiSupport {
    private UiSupport() {}

    static Image image(String path) {
        return new Image(Objects.requireNonNull(UiSupport.class.getResourceAsStream(path), "Missing resource " + path));
    }

    static Label label(String text, String... classes) {
        Label label = new Label(text);
        label.getStyleClass().addAll(classes);
        label.setWrapText(true);
        return label;
    }

    static Button button(String text, String style, Runnable action) {
        Button button = new Button(text);
        button.getStyleClass().addAll("button", style);
        button.setOnAction(event -> action.run());
        return button;
    }

    static VBox card(Node... children) {
        VBox box = new VBox(12, children);
        box.getStyleClass().add("card");
        return box;
    }

    static HBox row(double gap, Node... children) {
        HBox box = new HBox(gap, children);
        box.setAlignment(Pos.CENTER_LEFT);
        return box;
    }

    static Region grow() {
        Region region = new Region();
        HBox.setHgrow(region, Priority.ALWAYS);
        return region;
    }

    static HBox tags(String csv) {
        HBox tags = new HBox(6);
        for (String tag : csv.split(",")) {
            tags.getChildren().add(label(tag.trim(), "tag"));
        }
        return tags;
    }

    static Label logo(String text) {
        Label logo = new Label(text.substring(0, 1));
        logo.getStyleClass().add("logo");
        logo.setMinSize(44, 44);
        logo.setAlignment(Pos.CENTER);
        return logo;
    }

    static VBox head(String eyebrow, String title, String subtitle, Node action) {
        VBox left = new VBox(4, label(eyebrow, "eyebrow"), label(title, "h1"), label(subtitle, "muted"));
        HBox header = row(10, left, grow());
        if (action != null) {
            header.getChildren().add(action);
        }
        return new VBox(header);
    }

    static VBox page(Node... children) {
        VBox page = new VBox(20, children);
        page.setPadding(new Insets(28, 36, 36, 36));
        return page;
    }

    static String formatDate(String date) {
        return LocalDate.parse(date).format(DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.ENGLISH));
    }

    static void toast(Scene scene, String message) {
        Alert alert = new Alert(Alert.AlertType.INFORMATION, message);
        alert.setHeaderText(null);
        if (scene != null) {
            alert.getDialogPane().getStylesheets().addAll(scene.getStylesheets());
            if (scene.getWindow() != null) {
                alert.initOwner(scene.getWindow());
            }
        }
        alert.showAndWait();
    }
}
