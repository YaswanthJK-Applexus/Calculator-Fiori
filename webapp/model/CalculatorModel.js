sap.ui.define([
    "sap/ui/model/json/JSONModel"
],
    function (JSONModel) {
        "use strict";

        return {
            /**
             * Creates and returns the calculator's state model.
             * @returns {sap.ui.model.json.JSONModel} The calculator model.
             */
            createCalculatorModel: function () {
                var oModel = new JSONModel({
                    display:        "0",    //Current Number on Screen
                    expression:     "",     //Full Expression in small font
                    currentInput:   "",     //Number typed right now
                    fullExpression: "",     // Raw Expression String
                    hasResult:      false,  // True After = is pressed
                    isError:        false   // true if invalid expression
                });
                return oModel;
            }
        };

    });