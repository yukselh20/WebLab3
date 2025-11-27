package com.hamza.lab3.beans;

import com.hamza.lab3.model.Result;
import jakarta.enterprise.context.SessionScoped;
import jakarta.faces.application.FacesMessage;
import jakarta.faces.component.UIComponent;
import jakarta.faces.context.FacesContext;
import jakarta.faces.validator.ValidatorException;
import jakarta.inject.Inject;
import jakarta.inject.Named;
import java.io.Serializable;
import java.util.Map;

@Named
@SessionScoped
public class PointChecker implements Serializable {

    @Inject
    private ResultManager resultManager;

    private Double r = 1.0;
    private Integer x = 0;
    private Double y;
    private Result lastCheckedPoint;


    public void checkPointFromInput() {
        if (x != null && y != null && r != null) {
            processCheck(x.doubleValue(), y, r);
        }
    }

    public void checkPointFromClick() {
        Map<String, String> params = FacesContext.getCurrentInstance().getExternalContext().getRequestParameterMap();
        try {
            double clickX = Double.parseDouble(params.get("clickX"));
            double clickY = Double.parseDouble(params.get("clickY"));
            processCheck(clickX, clickY, r);
        } catch (NumberFormatException | NullPointerException e) {
            e.printStackTrace();
        }
    }

    private void processCheck(double valX, double valY, double valR) {
        boolean hit = isPointInRegion(valX, valY, valR);
        Result result = new Result(valX, valY, valR, hit);
        resultManager.saveResult(result);
        this.lastCheckedPoint = result;
    }

    private boolean isPointInRegion(double x, double y, double r) {
        if (r <= 0) return false;
        if (x >= 0 && y >= 0) return x <= r && y <= r;
        if (x <= 0 && y >= 0) return (x * x + y * y) <= (r * r);
        if (x <= 0 && y <= 0) return (x + 2 * y + r) >= 0;
        return false;
    }


    public void validateY(FacesContext context, UIComponent component, Object value) throws ValidatorException {

        if (value == null) {
            throw new ValidatorException(new FacesMessage(FacesMessage.SEVERITY_ERROR, "Y value is required.", null));
        }

        try {
            String rawInput = value.toString();

            if (rawInput.contains(".")) {
                String[] parts = rawInput.split("\\.");
                if (parts.length > 1 && parts[1].length() > 15) {
                    throw new ValidatorException(new FacesMessage(FacesMessage.SEVERITY_ERROR,
                            "Precision error.", "Y can have at most 15 decimal places."));
                }
            }


            Double val = Double.parseDouble(rawInput);
            if (val < -3.0 || val > 5.0) {
                throw new ValidatorException(new FacesMessage(FacesMessage.SEVERITY_ERROR,
                        "Y out of range.", "Y must be between -3 and 5."));
            }

        } catch (NumberFormatException e) {
            throw new ValidatorException(new FacesMessage(FacesMessage.SEVERITY_ERROR,
                    "Invalid format.", "Y must be a valid number."));
        }
    }

    public void validateR(FacesContext context, UIComponent component, Object value) {
        try {
            Double val = Double.parseDouble(value.toString());
            if (val < 1 || val > 3) throw new ValidatorException(new FacesMessage("R out of range"));
        } catch (Exception e) {
            throw new ValidatorException(new FacesMessage("Invalid R"));
        }
    }

    public void clearForm() {
        this.x = 0;
        this.y = null;
        this.r = 1.0;
        this.lastCheckedPoint = null;
    }


    public Double getR() { return r; }
    public void setR(Double r) { this.r = r; }
    public Integer getX() { return x; }
    public void setX(Integer x) { this.x = x; }
    public Double getY() { return y; }
    public void setY(Double y) { this.y = y; }
    public Result getLastCheckedPoint() { return lastCheckedPoint; }
}