package com.withruntime;

import com.withruntime.generated.Kit;
import com.withruntime.generated.Sandboxes;
import com.withruntime.generated.Transport;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * The SDK as a customer uses it, against a live API: RUNTIME_API_URL, and the key in the file RUNTIME_API_KEY_FILE
 * names (never printed). Skipped without one; any failure exits 1 with its reason.
 */
public final class LiveCheck {
  public static void main(String[] args) throws Exception {
    String file = System.getenv("RUNTIME_API_KEY_FILE");
    if (file == null) {
      System.out.println("skipped: no RUNTIME_API_KEY_FILE");
      return;
    }
    String key = Files.readString(Path.of(file)).trim().replaceFirst("(?i)^Bearer\\s+", "");
    Kit kit = new Kit(new Transport(key, System.getenv("RUNTIME_API_URL"), 2));
    Sandboxes.Sandbox made = kit.sandboxes.create(new Sandboxes.SandboxCreate().labels(Map.of("sdk", "live-test")), null);
    try {
      Sandboxes.Process run = kit.sandboxes.exec(made.id, new Sandboxes.ExecRequest().cmd("echo hello"), null);
      check(run.exitCode != null && run.exitCode == 0 && "hello".equals(String.valueOf(run.stdout).trim()), "exec answered " + run.exitCode + " " + run.stdout);
      check(made.id.equals(kit.sandboxes.get(made.id, null, null).id), "get answered another machine");
    } finally {
      kit.sandboxes.delete(made.id, null);
    }
    try {
      kit.sandboxes.get("sbx_0000000000000000000000000000", null, null);
      check(false, "a machine that is no one's was found");
    } catch (Transport.ApiException e) {
      check(e.status == 404, "a machine that is no one's answered " + e.status);
    }
    System.out.println("ok");
  }

  private static void check(boolean held, String otherwise) {
    if (!held) {
      System.err.println(otherwise);
      System.exit(1);
    }
  }
}
