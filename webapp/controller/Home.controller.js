sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "com/applexus/calculator1/model/CalculatorModel"
], (Controller, CalculatorModel) => {
    "use strict";

    return Controller.extend("com.applexus.calculator1.controller.Home", {

        /* ------------------------------------------------------------------ */
        /*  Lifecycle                                                           */
        /* ------------------------------------------------------------------ */

        onInit() {
            const oModel = CalculatorModel.createCalculatorModel();
            this.getView().setModel(oModel, "calcModel");
            this._applyStyles();
        },

        /* ------------------------------------------------------------------ */
        /*  Private Helpers                                                     */
        /* ------------------------------------------------------------------ */

        _getModel() {
            return this.getView().getModel("calcModel");
        },

        _getData() {
            return this._getModel().getData();
        },

        _setData(oChanges) {
            const oModel = this._getModel();
            const oData  = oModel.getData();
            Object.assign(oData, oChanges);
            oModel.refresh(true);
        },

        _formatExpression(sExpr) {
            return sExpr
                .replace(/\*/g, " × ")
                .replace(/\//g, " ÷ ")
                .replace(/\+/g, " + ")
                .replace(/(\d)-/g, "$1 − ")
                .trim();
        },

        _evaluate(sExpr) {
            if (!/^[\d+\-*/. ()]+$/.test(sExpr)) return { error: true };
            try {
                const result = Function('"use strict"; return (' + sExpr + ')')();
                if (!isFinite(result)) return { error: true };
                return { value: String(parseFloat(result.toPrecision(12))) };
            } catch (e) {
                return { error: true };
            }
        },

        _replaceLastToken(sExpr, sNew) {
            if (!sExpr) return sNew;
            const aParts = sExpr.split(/([+\-*/])/);
            aParts[aParts.length - 1] = sNew;
            return aParts.join("");
        },

        _applyStyles() {
            const sId = "calcCustomStyles";
            if (document.getElementById(sId)) return;

            const oStyle = document.createElement("style");
            oStyle.id = sId;
           oStyle.textContent = `
    #DisplayArea {
        width: fit-content !important;
        margin: 0 auto !important;   /* centers the container */
        display: block;
    }

    #expressionLabel .sapMLabelText {
        font-size: 0.78rem !important;
        color: #999 !important;
        display: block !important;
        text-align: right !important;
        min-height: 1.3em;
        word-break: break-all;
    }

    #displayField input,
    #displayField .sapMInputBaseInner {
        font-size: 2.4rem !important;
        font-weight: 700 !important;
        text-align: right !important;
        border: none !important;
        border-bottom: 2px solid #0a6ed1 !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: #1d2d3e !important;
    }

    .sapUiLayoutGridCell { padding: 3px !important; }
    .sapMBtn { min-height: 58px !important; }
    .sapMBtnInner { font-size: 1.1rem !important; border-radius: 8px !important; }
`;
            document.head.appendChild(oStyle);
        },

        /* ------------------------------------------------------------------ */
        /*  Button Handlers                                                     */
        /* ------------------------------------------------------------------ */

        onDigit(oEvent) {
            const sDigit = oEvent.getSource().getText();
            const d      = this._getData();

            if (d.hasResult || d.isError) {
                this._setData({
                    fullExpression: sDigit,
                    currentInput:   sDigit,
                    display:        sDigit,
                    expression:     "",
                    hasResult:      false,
                    isError:        false
                });
                return;
            }

            let sInput = d.currentInput;
            if (sInput === "0" && sDigit !== ".") sInput = sDigit;
            else sInput = sInput + sDigit;

            const sFullExpr = this._replaceLastToken(d.fullExpression, sInput);

            this._setData({
                currentInput:   sInput,
                fullExpression: sFullExpr,
                display:        sInput,
                expression:     this._formatExpression(sFullExpr)
            });
        },

        onDoubleZero() {
            const d = this._getData();
            if (!d.currentInput || d.currentInput === "0") return;
            const sInput    = d.currentInput + "00";
            const sFullExpr = this._replaceLastToken(d.fullExpression, sInput);
            this._setData({
                currentInput:   sInput,
                fullExpression: sFullExpr,
                display:        sInput,
                expression:     this._formatExpression(sFullExpr)
            });
        },

        onOperator(oEvent) {
             const sText = oEvent.getSource().getText();
    const d      = this._getData();

    // Use Unicode escapes to avoid encoding mismatch with XML view symbols
    const oOpMap = {
        "\u00F7": "/",   // ÷
        "\u00D7": "*",   // ×
        "\u2212": "-",   // −
        "+":      "+"
    };
    const sOp = oOpMap[sText];

    if (!sOp || d.isError) return;

    let sExpr   = d.fullExpression || d.display || "0";
    const sLast = sExpr.slice(-1);

    if (["+", "-", "*", "/"].indexOf(sLast) !== -1)
        sExpr = sExpr.slice(0, -1) + sOp;
    else
        sExpr = sExpr + sOp;

    this._setData({
        fullExpression: sExpr,
        currentInput:   "",
        display:        d.display,
        expression:     this._formatExpression(sExpr),
        hasResult:      false
    });
},

        onDecimal() {
            const d = this._getData();
            if (d.isError) return;

            let sInput = d.currentInput;
            if (sInput.indexOf(".") !== -1) return;

            sInput = (sInput === "" || d.hasResult) ? "0." : sInput + ".";

            const sFullExpr = this._replaceLastToken(d.fullExpression, sInput);

            this._setData({
                currentInput:   sInput,
                fullExpression: sFullExpr,
                display:        sInput,
                expression:     this._formatExpression(sFullExpr),
                hasResult:      false
            });
        },

        onEquals() {
            const d = this._getData();
            if (d.isError) return;

            const sClean = (d.fullExpression || "").replace(/[+\-*/]$/, "");
            if (!sClean) return;

            const oResult = this._evaluate(sClean);

            if (oResult.error) {
                this._setData({
                    display:    "Error",
                    expression: this._formatExpression(sClean) + " =",
                    isError:    true,
                    hasResult:  false
                });
            } else {
                this._setData({
                    display:        oResult.value,
                    expression:     this._formatExpression(sClean) + " =",
                    currentInput:   oResult.value,
                    fullExpression: oResult.value,
                    hasResult:      true,
                    isError:        false
                });
            }
        },

        onAC() {
            this._setData({
                display:        "0",
                expression:     "",
                currentInput:   "",
                fullExpression: "",
                hasResult:      false,
                isError:        false
            });
        },

        onToggleSign() {
            const d = this._getData();
            if (d.isError) return;

            const sInput = d.currentInput || d.display;
            if (!sInput || sInput === "0") return;

            const sToggled  = sInput.charAt(0) === "-" ? sInput.slice(1) : "-" + sInput;
            const sFullExpr = this._replaceLastToken(d.fullExpression, sToggled);

            this._setData({
                currentInput:   sToggled,
                fullExpression: sFullExpr,
                display:        sToggled,
                expression:     this._formatExpression(sFullExpr)
            });
        },

        onPercent() {
            const d = this._getData();
            if (d.isError) return;

            const sInput = d.currentInput || d.display;
            if (!sInput || sInput === "0") return;

            const sVal      = String(parseFloat((parseFloat(sInput) / 100).toPrecision(12)));
            const sFullExpr = this._replaceLastToken(d.fullExpression, sVal);

            this._setData({
                currentInput:   sVal,
                fullExpression: sFullExpr,
                display:        sVal,
                expression:     this._formatExpression(sFullExpr)
            });
        }

    });
});