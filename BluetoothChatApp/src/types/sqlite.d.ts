declare module 'react-native-sqlite-storage' {
  export interface SQLiteDatabase {
    executeSql(sql: string, params?: any[]): Promise<[any, any]>;
    close(): Promise<void>;
  }

  export interface SQLiteResultSet {
    rows: {
      length: number;
      item(index: number): any;
    };
  }

  const SQLite: {
    DEBUG(debug: boolean): void;
    enablePromise(enable: boolean): void;
    openDatabase(config: {
      name: string;
      location: string;
    }): Promise<SQLiteDatabase>;
  };

  export default SQLite;
}
