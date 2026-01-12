sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/export/Spreadsheet",
    "sap/ui/export/library",
    "sap/m/MessageToast"
], (Controller, Spreadsheet, library, MessageToast) => {
    "use strict";

    return Controller.extend("customeragingreport.controller.View1", {
        onInit() {
            var summaryModel = new sap.ui.model.json.JSONModel();
            this.getView().setModel(summaryModel, "summaryModel");

        },
        onAfterRendering: function () {
            var oTable = this.byId("idGridTableDetail");
            // var oTable = oSmartTable.getTable(); 
            oTable.setVisibleRowCountMode("Fixed")
            oTable.setVisibleRowCount(15);

            oTable.attachEvent("rowsUpdated", this.calculateTotals.bind(this));
            this.calculateTotals();
            this.updateTableHeaderCount();
            this.summarycalculates();
        },
        calculateTotals: function () {
            var oModel = this.getView().getModel();
            var sPath = "/zc_cds_fi_cust_againg_detail"; 
            var oSmartFilter = this.byId("idSmartFilterBar");
                var aSmartFilters = oSmartFilter.getFilters();
                var aFilters = [];

                function extractFilters(aFiltersArray) {
                    aFiltersArray.forEach(function(oFilter) {
                        if (oFilter.aFilters) {
                            extractFilters(oFilter.aFilters);
                        } else if (oFilter.sPath && oFilter.sOperator && oFilter.oValue1 !== undefined) {
                            var sOperator = oFilter.sOperator;
                            var vValue = oFilter.oValue1;

                            if (oFilter.sPath === "PostingDate") {
                                sOperator = "LE"; 
                            }

                            aFilters.push(new sap.ui.model.Filter(oFilter.sPath, sOperator, vValue));
                        }
                    });
                }
                extractFilters(aSmartFilters); 

            oModel.read(sPath, {
                filters: aFilters,
                urlParameters: { 
                    "$top": 10000 
                },  
                success: function(oData) {

                    let balanceTotal = 0;
                    let amountTotal = 0;

                    oData.results.forEach(function(oData) {
                        balanceTotal += parseFloat(oData.Balance) || 0;
                        amountTotal += parseFloat(oData.AmountInCompanyCodeCurrency) || 0;
                    });

                    // this.byId("idAmtTotal").setText("Total Invoice Gross Amount: " + amountTotal.toFixed(2));
                    this.byId("idAmtTotal").setText(
                        "Total Invoice Gross Amount: " + this.formatNumberIN(amountTotal)
                    );
                    this.byId("idQtyTotal").setText(
                        "Total Balance: " + this.formatNumberIN(balanceTotal)
                    );
                }.bind(this)
            });
        },
        formatNumberIN: function (value) {
            if (value === null || value === undefined || value === "") {
                return "0";
            }
            return new Intl.NumberFormat("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(parseFloat(value));
        },
        invoiceFormatter: function (amount, currency) {
            if (amount == null || currency == null) {
                return "";
            }
            return this.formatNumberIN(amount);
        },
        formatDateToMedium: function (value) {
            if (!value) return "";
            if (value instanceof Date === false) {
                value = new Date(value);
            }

            return sap.ui.core.format.DateFormat.getDateInstance({ style: "medium" }).format(value);
        },
        summarycalculates:function(){
            var oTable = this.byId("idGridTableSummary");   
            var oBinding = oTable.getBinding("rows");      
            if (!oBinding) return;

            var aContexts = oBinding.getContexts();       
            let grandTotal = 0;

            aContexts.forEach(function(ctx){
                var oData = ctx.getObject();
                grandTotal += parseFloat(oData.AgingTotal) || 0;
            });

            this.byId("idGrandTotal").setText("Grand Total: " + this.formatNumberIN(grandTotal));
        },
        updateTableHeaderCount: function () {
    
            var oDetailTable = this.byId("idGridTableDetail");
            if (oDetailTable) {
                var oDetailBinding = oDetailTable.getBinding("rows");
                if (oDetailBinding) {
                    oDetailBinding.attachDataReceived(function () {
                        var iTotalRecords = oDetailBinding.getLength();
                        this.byId("idTableHeaderCount").setText("Detail Records(" + iTotalRecords + ")");
                    }.bind(this));
                    oDetailBinding.getContexts(0, oDetailBinding.getLength());
                }
            }
        },

        
        onPressGo(oEvent) {
            const oSmartTable = oEvent.getSource(); 
            const aSmartFilters = oSmartTable.getFilters(); 

            const aFinalFilters = [];

            function extractFilters(aFilters) {
                aFilters.forEach(function (oFilter) {
                    if (oFilter.aFilters) {
                        extractFilters(oFilter.aFilters);
                    } else if (oFilter.sPath && oFilter.sOperator && oFilter.oValue1 !== undefined) {
                        let sOperator = oFilter.sOperator;

                        if (oFilter.sPath === "PostingDate") {
                            sOperator = "LE";
                        }

                        aFinalFilters.push(
                            new sap.ui.model.Filter(oFilter.sPath, sOperator, oFilter.oValue1)
                        );
                    }
                });
            }
            extractFilters(aSmartFilters);
            const oGridTable = this.byId("idGridTableDetail");
            const oBinding = oGridTable.getBinding("rows");

            oBinding.filter(aFinalFilters);
            this.updateTableHeaderCount();
            this.calculateTotals();
            this.summarycalculates();
            
        },
        onSelectTableTypeRBtn: function (oEvent) {
            this.sSelected = oEvent.getSource().getSelectedButton().getText();
            var oDetailTable = this.getView().byId("idGridTableDetail");
            var oSummaryTable = this.getView().byId("idGridTableSummary");
            var oDetailFilter = this.getView().byId("idSmartFilterBar");

            if (this.sSelected === "Summary") {
                oDetailTable.setVisible(false);
                oDetailFilter.setVisible(false);

                oSummaryTable.setVisible(true);

                this.LoadSummaryTable();
            } else {
                oSummaryTable.setVisible(false);
                oDetailTable.setVisible(true);
                oDetailFilter.setVisible(true);
            }
        },
        LoadSummaryTable() {
            const aSummaryFilters = this.getView().byId("idSmartFilterBar").getFilters();
            const aFinalFilters = [];
            let sPostingDate = null;
            // Extract and customize filters
            function extractFilters(aFilters) {
                aFilters.forEach(function (oFilter) {
                    if (oFilter.aFilters) {
                        extractFilters(oFilter.aFilters);
                    } else if (oFilter.sPath && oFilter.oValue1 !== undefined) {
                        let sOperator = oFilter.sOperator;
                        let vValue = oFilter.oValue1;

                        if (oFilter.sPath === "PostingDate") {
                            // Replace EQ with LE and capture the date
                            sOperator = "LE";
                            sPostingDate = vValue; // Date object
                        } else {
                            aFinalFilters.push(new sap.ui.model.Filter(oFilter.sPath, sOperator, vValue));
                        }
                    }
                });
            }
            extractFilters(aSummaryFilters);
            // Default/fallback PostingDate
            if (!sPostingDate) {
                MessageToast.show("Please select a Posting Date.");
                return;
            }

            // Convert to OData datetime format: datetime'YYYY-MM-DDTHH:MM:SS'
            const sDateString = sPostingDate.toISOString().split(".")[0];

            // 🔐 Encode just the parameter value safely
            const sEncodedDate = encodeURIComponent(`datetime'${sDateString}'`);

            // 🔗 Final read path with encoded parameter
            const sReadPath = `/FI_CUST_AGING_SUM_V1(p_open_key_date=${sEncodedDate})/Set`;

            var summaryModel = this.getView().getModel("summaryModel");
            // 🔄 OData read
            const oModel = this.getView().getModel();

            sap.ui.core.BusyIndicator.show()
            oModel.read(sReadPath, {
                filters: aFinalFilters,
                success: function (oData) {
                    console.log("Read success", oData);
                    summaryModel.setProperty("/", oData);
                    summaryModel.updateBindings(true);
                    var icount=oData.results.length;
                    this.byId("idTableHeaderCountSummary").setText("Summary Records(" + icount + ")");
                    this.summarycalculates();
                    sap.ui.core.BusyIndicator.hide()
                }.bind(this),
                error: function (oError) {
                    console.error("Read error", oError);
                    MessageBox.error("Failed to fetch data. Please check the filters or try again.");
                    sap.ui.core.BusyIndicator.hide()
                }
            });
        },

        onExport: function () {
            sap.ui.core.BusyIndicator.show()
            var oView = this.getView();
            var sSelected = oView.byId("idRadioBtnGup").getSelectedButton().getText();
            var oTable = sSelected === "Detail" ? oView.byId("idGridTableDetail") : oView.byId("idGridTableSummary");

            
            var aColumns = [];
            oTable.getColumns().forEach(function (col) {
                var sLabel = col.getLabel().getText();
                var oTemplate = col.getTemplate();
                var oBindingInfo = oTemplate.getBindingInfo("text");
                if (oBindingInfo && oBindingInfo.parts && oBindingInfo.parts[0]) {
                    aColumns.push({
                        label: sLabel,
                        property: oBindingInfo.parts[0].path
                    });
                }
            });

            var aFinalColumns = [];

            aColumns.forEach(col => {
                aFinalColumns.push(col);

                if (col.property === "AmountInCompanyCodeCurrency") {
                    aFinalColumns.push({
                        label: "Amount Currency",
                        property: "CompanyCodeCurrency"
                    });
                }

                if (col.property === "Balance") {
                    aFinalColumns.push({
                        label: "Balance Currency",
                        property: "CompanyCodeCurrency"
                    });
                }
            });

            if (sSelected === "Detail") {
                var oModel = oTable.getModel();
                var sPath = oTable.getBinding("rows").getPath();
                var oSmartFilter = oView.byId("idSmartFilterBar");
                var aSmartFilters = oSmartFilter.getFilters();
                var aFilters = [];

                function extractFilters(aFiltersArray) {
                    aFiltersArray.forEach(function(oFilter) {
                        if (oFilter.aFilters) {
                            extractFilters(oFilter.aFilters);
                        } else if (oFilter.sPath && oFilter.sOperator && oFilter.oValue1 !== undefined) {
                            var sOperator = oFilter.sOperator;
                            var vValue = oFilter.oValue1;

                            if (oFilter.sPath === "PostingDate") {
                                sOperator = "LE"; 
                            }

                            aFilters.push(new sap.ui.model.Filter(oFilter.sPath, sOperator, vValue));
                        }
                    });
                }
                extractFilters(aSmartFilters);

                oModel.read(sPath, {
                    filters: aFilters,
                    urlParameters: { $top: 10000 },
                    success: function (oData) {
                        var aRows = oData.results;
                        if (!aRows || aRows.length === 0) {
                            sap.m.MessageToast.show("No data available to export");
                            return;
                        }

                        var aExportData = aRows.map(function (oObj) {
                            var oRowData = {};

                            aFinalColumns.forEach(col => {
                                var sProp = col.property;
                                var val = oObj[sProp];
                                if (sProp === "PostingDate" || sProp === "NetDueDate") {
                                    oRowData[col.label] = this.formatDateToMedium(val);
                                } 
                                else if (sProp === "Balance" || sProp === "AmountInCompanyCodeCurrency") {
                                    oRowData[col.label] =  this.formatNumberIN(val);
                                }
                                else {
                                    oRowData[col.label] = val;
                                }
                            });

                            return oRowData;
                        }.bind(this));

                        var fBalanceTotal = 0, fAmountTotal = 0;
                        aRows.forEach(function (obj) {
                            var fBalance = parseFloat(obj.Balance);
                            var fAmount = parseFloat(obj.AmountInCompanyCodeCurrency);
                            if (!isNaN(fBalance)) fBalanceTotal += fBalance;
                            if (!isNaN(fAmount)) fAmountTotal += fAmount;
                        });

                        var oTotalRow = {};
                        aFinalColumns.forEach((col) => {
                            var sLabel = col.label;
                            if (sLabel === "Balance") {
                                oTotalRow[sLabel] = "Total Balance: " + this.formatNumberIN(fBalanceTotal);
                            }
                            else if (sLabel === "Invoice Gross Amount") {
                                oTotalRow[sLabel] = "Total Amount: " + this.formatNumberIN(fAmountTotal);
                            }

                            else {
                                oTotalRow[sLabel] = "";
                            }
                        });
                        aExportData.push(oTotalRow);

                        var oSettings = {
                            workbook: { columns: aFinalColumns.map(col => ({ label: col.label, property: col.label })) },
                            dataSource: aExportData,
                            fileName: "Detail_Export.xlsx"
                        };
                        new sap.ui.export.Spreadsheet(oSettings).build().then(function () {
                            sap.ui.core.BusyIndicator.hide();
                            sap.m.MessageToast.show("Export completed");
                        });
                    }.bind(this),
                    error: function () {
                        sap.m.MessageToast.show("Failed to fetch data for export");
                    }
                });

            } else {
                var aRows = oTable.getBinding("rows").getContexts().map(function(ctx) { return ctx.getObject(); });
                if (!aRows || aRows.length === 0) {
                    sap.m.MessageToast.show("No data available to export");
                    return;
                }

                var that = this;

                var aExportData = aRows.map(function (oObj) {
                    var oRowData = {};

                    aColumns.forEach(function (col) {
                        var sProp = col.property;
                        var vValue = oObj[sProp];

                        if (!isNaN(vValue) && vValue !== null && vValue !== "") {
                            oRowData[col.label] = that.formatNumberIN(vValue);
                        } else {
                            oRowData[col.label] = vValue;
                        }
                    });

                    return oRowData;
                });

                var fAgingTotal = 0;
                aRows.forEach(function(obj) {
                    var val = parseFloat(obj.AgingTotal);
                    if (!isNaN(val)) fAgingTotal += val;
                });

                const oTotalRow = {};
                aColumns.forEach(col => {
                    if (col.label.toLowerCase().includes("total")) {
                        oTotalRow[col.label] = "Grand Total: " + this.formatNumberIN(fAgingTotal);
                    } else {
                        oTotalRow[col.label] = "";
                    }
                });

                aExportData.push(oTotalRow);

                var oSettings = {
                    workbook: { columns: aColumns.map(col => ({ label: col.label, property: col.label })) },
                    dataSource: aExportData,
                    fileName: "Summary_Export.xlsx"
                };
                new sap.ui.export.Spreadsheet(oSettings).build().then(function () {
                    sap.ui.core.BusyIndicator.hide();
                    sap.m.MessageToast.show("Export completed");
                });
            }
        },

    });
});