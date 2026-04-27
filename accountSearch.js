import { LightningElement, wire } from 'lwc';
import searchAccounts from '@salesforce/apex/AccountSearchControlller.searchAccounts';
import getContactsByAccount from '@salesforce/apex/AccountSearchControlller.getContactsByAccount';
import createAccount from '@salesforce/apex/AccountSearchControlller.createAccount'; 
import deleteAccount from '@salesforce/apex/AccountSearchControlller.deleteAccount';
import deleteContact from '@salesforce/apex/AccountSearchControlller.deleteContact';
import deleteMultipleAccounts from '@salesforce/apex/AccountSearchControlller.deleteMultipleAccounts';

import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

const COLUMNS = [
    { label: 'Account Name', fieldName: 'Name' },
    { label: 'Industry', fieldName: 'Industry' },
    { label: 'City', fieldName: 'BillingCity' },
    { label: 'State', fieldName: 'BillingState' },
    { label: 'Phone', fieldName: 'Phone' },

    {
        label: 'Contacts',
        type: 'button',
        typeAttributes: {
            label: 'View Contacts',
            name: 'view_contacts',
            variant: 'brand'
        }
    },
    {
        label: 'Delete',
        type: 'button-icon',
        typeAttributes: {
            iconName: 'utility:delete',
            name: 'delete_account',
            variant: 'destructive'
        }
    }
];

const CONTACT_COLUMNS = [
    { label: 'First Name', fieldName: 'FirstName' },
    { label: 'Last Name', fieldName: 'LastName' },
    { label: 'Email', fieldName: 'Email' },
    {
        type: 'button-icon',
        typeAttributes: {
            iconName: 'utility:delete',
            name: 'delete_contact',
            variant: 'destructive'
        }
    }
];

export default class AccountSearch extends LightningElement {

    searchKey = '';
    accounts;
    contacts;

    columns = COLUMNS;
    contactColumns = CONTACT_COLUMNS;

    isCreateModalOpen = false;
    isModalOpen = false;
    isLoading = false;

    //  COMMON DELETE POPUP
    isDeleteModalOpen = false;
    deleteType = ''; // contact / account / bulk
    recordId;

    selectedAccountIds = [];

    wiredResult;
    delayTimeout;

    get isDeleteDisabled() {
        return this.selectedAccountIds.length === 0;
    }
     
    get isDeleteVisible() {
        return this.selectedAccountIds.length > 0;
    }

    @wire(searchAccounts, { searchKey: '$searchKey' })
    wiredAccounts(result) {
        this.wiredResult = result;
        if (result.data)
            { this.accounts = result.data;
    }
    else if (result.error) {
        this.accounts = [];
        this.showToast('Error', 'Search failed', 'error');
        console.log('Search Error:', result.error);
    }
}


    handleChange(event) {
        // clearTimeout(this.delayTimeout);
        // this.delayTimeout = setTimeout(() => {
            this.searchKey = event.target.value;
        // }, 500);
    }

    handleRowSelection(event) {
        this.selectedAccountIds = event.detail.selectedRows.map(r => r.Id);
    }

    //  BULK DELETE (OPEN POPUP)
    handleDeleteSelected() {
        if (this.selectedAccountIds.length === 0) {
            this.showToast('Error', 'Select at least one account', 'error');
            return;
        }

        this.deleteType = 'bulk';
        this.isDeleteModalOpen = true;
    }

    handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName === 'view_contacts') {
            getContactsByAccount({ accountId: row.Id })
                .then(result => {
                    this.contacts = result;
                    this.isModalOpen = true;
                });
        }

        else if (actionName === 'delete_account') {
            this.deleteType = 'account';
            this.recordId = row.Id;
            this.isDeleteModalOpen = true;
        }
    }

    // CONTACT DELETE (OPEN POPUP)
    handleContactAction(event) {
        const row = event.detail.row;

        this.deleteType = 'contact';
        this.recordId = row.Id;
        this.isDeleteModalOpen = true;
    }

    //  CLOSE POPUP
    closeDeleteModal() {
        this.isDeleteModalOpen = false;
    }

    // CONFIRM DELETE (MAIN LOGIC)
    confirmDelete() {
        this.isLoading = true; // ✅ START SPINNER

        // ACCOUNT DELETE
        if (this.deleteType === 'account') {
            deleteAccount({ accountId: this.recordId })
                .then(() => {
                    this.showToast('Success', 'Account deleted', 'success');
                    refreshApex(this.wiredResult);
                })
                .catch(error => {
                    let msg = error.body?.message || 'Cannot delete';
                    this.showToast('Error', msg, 'error');
                })
                .finally(() => {
                this.isLoading = false; // ❌ STOP SPINNER
                this.closeDeleteModal();
                });
        }

        // CONTACT DELETE
        else if (this.deleteType === 'contact') {
            deleteContact({ contactId: this.recordId })
                .then(() => {
                    this.showToast('Success', 'Contact deleted', 'success');

                    this.contacts = this.contacts.filter(
                        con => con.Id !== this.recordId
                    );
                })
                .catch(error => {
                    let msg = error.body?.message || 'Cannot delete contact';
                    this.showToast('Error', msg, 'error');
                    })
                 .finally(() => {
                 this.isLoading = false;
                 this.closeDeleteModal();
                });
        }

        // BULK DELETE
        else if (this.deleteType === 'bulk') {
            deleteMultipleAccounts({ accountIds: this.selectedAccountIds })
                .then(() => {
                    this.showToast('Success', 'Accounts deleted', 'success');
                    this.selectedAccountIds = [];
                    refreshApex(this.wiredResult);
                })
                .catch(error => {
                    let msg = error.body?.message || 'Some records failed';
                    this.showToast('Error', msg, 'error');
                    })
            .finally(() => {
                this.isLoading = false;
                this.closeDeleteModal();
                });
        }

        this.closeDeleteModal();
    }

    openCreateModal() {
        this.isModalOpen = false;
        this.isCreateModalOpen = true;
    }

    closeCreateModal() {
        this.isCreateModalOpen = false;
    }

    closeModal() {
        this.isModalOpen = false;
        this.contacts = [];
    }

    handleName(e) { this.accName = e.target.value; }
    handleIndustry(e) { this.industry = e.target.value; }
    handleCity(e) { this.billingCity = e.target.value; }
    handleState(e) { this.billingState = e.target.value; }
    handlePhone(e) { this.phone = e.target.value; }

    handleCreateAccount() {
        if (!this.accName) {
            this.showToast('Error', 'Name required', 'error');
            return;
        }

        createAccount({
            accName: this.accName,
            industry: this.industry,
            billingCity: this.billingCity,
            billingState: this.billingState,
            phone: this.phone
        })
        .then(() => {
            this.showToast('Success', 'Account Created', 'success');
            this.closeCreateModal();
            return refreshApex(this.wiredResult);
        })
        .catch(error => {
            let msg = error.body?.message || 'Error';
            this.showToast('Error', msg, 'error');
        });
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}