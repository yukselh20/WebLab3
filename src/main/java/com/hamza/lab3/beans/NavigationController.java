package com.hamza.lab3.beans;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Named;

@Named
@RequestScoped
public class NavigationController {

    public String goToMain() {
        return "main";
    }

    public String goToIndex() {
        return "index";
    }
}