public with sharing class AccountSearchControlller {
    
     @AuraEnabled(cacheable=true)
    public static List<Account> searchAccounts(String searchKey) {
        
        if(String.isBlank(searchKey)) {
            return [
                SELECT Id, Name, Industry,BillingCity, BillingState,Phone
                FROM Account
                ORDER BY Name
                LIMIT 50
            ];
        }
        
        return [
            SELECT Id, Name, Industry,BillingCity, BillingState,Phone
            FROM Account
            WHERE Name LIKE :('%' + searchKey + '%')
            ORDER BY Name
        ];
    }

    
    @AuraEnabled(cacheable=true)
    public static List<Contact> getContactsByAccount(Id accountId) {
        
        return [
            SELECT Id, FirstName, LastName, Email
            FROM Contact
            WHERE AccountId = :accountId
            ORDER BY LastName
        ];
    }
    @AuraEnabled
    public static Account createAccount(String accName, String industry, String billingCity, String billingState, String phone){

    if(String.isBlank(accName)){
        throw new AuraHandledException('Please enter Account Name');
    }

    List<Account> existingAcc = [
        SELECT Id 
        FROM Account 
        WHERE Name = :accName
        LIMIT 1
    ];

    if(!existingAcc.isEmpty()){
        throw new AuraHandledException('Account already exists');
    }

    Account acc = new Account();
    acc.Name = accName;
    acc.Industry = industry;
    acc.BillingCity = billingCity;
    acc.BillingState = billingState;
    acc.Phone = phone;
    insert acc;
    return acc;
}
    @AuraEnabled
    public static void deleteAccount(Id accountId){
    try {
        
        delete [SELECT Id FROM Account WHERE Id = :accountId];
    } catch (DmlException e) {
        throw new AuraHandledException('Cannot delete this Account because it has related Contacts or Cases.');
    }
}
   @AuraEnabled
   public static void deleteContact(Id contactId){
    try {
        delete [SELECT Id FROM Contact WHERE Id = :contactId];
    } catch (Exception e) {
        System.debug('DELETE ERROR: ' + e.getMessage());
        throw new AuraHandledException('Cannot delete contact');
    }
}
   @AuraEnabled
   public static void deleteMultipleAccounts(List<Id> accountIds) {
    try{
        delete [SELECT Id FROM Account WHERE Id IN :accountIds];
    }
    catch (DmlException e){
        throw new AuraHandledException(
            'Some Accounts cannot be deleted because they have related records.'
        );
    }
} 
} 

    

