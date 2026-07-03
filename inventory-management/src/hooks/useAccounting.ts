import { writeBatch, doc, WriteBatch } from "firebase/firestore";
import { db } from "../firebase";
import { buildCollectionPath } from "../config/trialConfig";
import { Account, JournalEntry, User } from "../types";
import { addAuditLogToBatch } from "../services/auditService";

export const DEFAULT_ACCOUNTS: Omit<Account, "createdAt">[] = [
  { id: "acc-cash", code: "1001", name: "الصندوق (النقدية)", type: "asset", balance: 0, isSystem: true },
  { id: "acc-bank", code: "1002", name: "البنك", type: "asset", balance: 0, isSystem: true },
  { id: "acc-ar", code: "1200", name: "العملاء (الذمم المدينة)", type: "asset", balance: 0, isSystem: true },
  { id: "acc-inventory", code: "1300", name: "المخزون", type: "asset", balance: 0, isSystem: true },
  { id: "acc-ap", code: "2000", name: "الموردين (الذمم الدائنة)", type: "liability", balance: 0, isSystem: true },
  { id: "acc-equity", code: "3000", name: "رأس المال", type: "equity", balance: 0, isSystem: true },
  { id: "acc-sales", code: "4000", name: "إيرادات المبيعات", type: "revenue", balance: 0, isSystem: true },
  { id: "acc-cogs", code: "5000", name: "تكلفة البضاعة المباعة", type: "expense", balance: 0, isSystem: true },
  { id: "acc-expenses", code: "6000", name: "المصروفات العامة", type: "expense", balance: 0, isSystem: true },
];

export const initializeAccounts = async (currentUser: User | null) => {
  const batch = writeBatch(db);
  const accountsPath = buildCollectionPath("accounts");
  
  DEFAULT_ACCOUNTS.forEach((acc) => {
    const accountData: Account = {
      ...acc,
      createdAt: new Date().toISOString()
    };
    batch.set(doc(db, accountsPath, acc.id), accountData);
  });

  addAuditLogToBatch(batch, "add", "account", "system", "تهيئة الدليل المحاسبي الافتراضي", currentUser);
  await batch.commit();
};

export const addJournalEntryToBatch = (
  batch: WriteBatch,
  entry: Omit<JournalEntry, "id" | "totalDebit" | "totalCredit">,
  accounts: Account[],
  currentUser: User | null
): string => {
  const entriesPath = buildCollectionPath("journalEntries");
  const accountsPath = buildCollectionPath("accounts");
  
  const id = `je-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  
  let totalDebit = 0;
  let totalCredit = 0;
  
  entry.lines.forEach(line => {
    totalDebit += line.debit;
    totalCredit += line.credit;
  });

  // Ensure double-entry accounting balance
  if (Math.abs(totalDebit - totalCredit) > 0.001) {
    throw new Error("القيد غير متزن! إجمالي المدين لا يساوي الدائن.");
  }

  const newEntry: JournalEntry = {
    ...entry,
    id,
    totalDebit,
    totalCredit
  };

  batch.set(doc(db, entriesPath, id), newEntry);

  // Update account balances
  const accountBalancesToUpdate: Record<string, number> = {};
  
  entry.lines.forEach(line => {
    const account = accounts.find(a => a.id === line.accountId);
    if (!account) return;
    
    // Calculate new balance based on account type
    let amountChange = 0;
    if (account.type === 'asset' || account.type === 'expense') {
      amountChange = line.debit - line.credit;
    } else {
      amountChange = line.credit - line.debit;
    }
    
    if (!accountBalancesToUpdate[line.accountId]) {
      accountBalancesToUpdate[line.accountId] = account.balance;
    }
    accountBalancesToUpdate[line.accountId] += amountChange;
  });

  Object.entries(accountBalancesToUpdate).forEach(([accountId, newBalance]) => {
    batch.update(doc(db, accountsPath, accountId), { balance: newBalance });
  });

  addAuditLogToBatch(
    batch,
    "add",
    "journalEntry",
    id,
    `تسجيل قيد يومية: ${entry.description}`,
    currentUser
  );

  return id;
};

export const addJournalEntry = async (
  entry: Omit<JournalEntry, "id" | "totalDebit" | "totalCredit">,
  accounts: Account[],
  currentUser: User | null
): Promise<string> => {
  const batch = writeBatch(db);
  const id = addJournalEntryToBatch(batch, entry, accounts, currentUser);
  await batch.commit();
  return id;
};

export const addAccount = async (account: Omit<Account, "id" | "createdAt" | "balance">, currentUser: User | null) => {
  const batch = writeBatch(db);
  const accountsPath = buildCollectionPath("accounts");
  const id = `acc-${Date.now()}`;
  
  const newAccount: Account = {
    ...account,
    id,
    balance: 0,
    createdAt: new Date().toISOString()
  };

  batch.set(doc(db, accountsPath, id), newAccount);
  
  addAuditLogToBatch(batch, "add", "account", id, `إضافة حساب جديد: ${account.name}`, currentUser);
  await batch.commit();
};
