import fs from "fs";
import os from "os";
import path from "path";

export interface Config {
  dbUrl: string;
  currentUserName?: string;
}

function getConfigFilePath(): string {
  const homeDir = os.homedir();
  return path.join(homeDir, ".gatorconfig.json");
}

function validateConfig(rawConfig: any): Config {
  if (typeof rawConfig !== "object" || rawConfig === null) {
    throw new Error("Invalid config: expected an object");
  }

  if (typeof rawConfig.db_url !== "string") {
    throw new Error("Invalid config: db_url must be a string");
  }

  const config: Config = {
    dbUrl: rawConfig.db_url,
  };

  if (rawConfig.current_user_name !== undefined) {
    if (typeof rawConfig.current_user_name !== "string") {
      throw new Error("Invalid config: current_user_name must be a string if present");
    }
    config.currentUserName = rawConfig.current_user_name;
  }

  return config;
}

function writeConfig(cfg: Config): void {
  const configPath = getConfigFilePath();
  
  const jsonConfig = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName || null
  };

  const jsonString = JSON.stringify(jsonConfig, null, 2);
  fs.writeFileSync(configPath, jsonString, { encoding: "utf-8" });
}

export function readConfig(): Config {
  const configPath = getConfigFilePath();
  
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config file not found at ${configPath}`);
  }

  const fileContent = fs.readFileSync(configPath, { encoding: "utf-8" });
  const rawConfig = JSON.parse(fileContent);
  
  return validateConfig(rawConfig);
}

export function setUser(username: string): void {
  const config = readConfig();
  config.currentUserName = username;
  writeConfig(config);
}
