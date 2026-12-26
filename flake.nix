{
  description = "kairos development environment";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAllSystems = f:
        nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      packages = forAllSystems (pkgs: {
        # The Plasma widget. A Plasma desktop finds it once it is installed.
        plasmoid = pkgs.runCommand "kairos-plasmoid" { } ''
          widget=$out/share/plasma/plasmoids/io.julianelda.kairos
          mkdir -p "$widget"
          cp -r --no-preserve=mode ${./plasma/package}/. "$widget"
          cp -r ${./icons-svg} "$widget/contents/icons"
        '';
      });

      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = with pkgs; [
            just # the root justfile
            bun # package manager and runtime
            nodejs # node_modules/.bin/{lefthook,nano-staged,playwright} are #!/usr/bin/env node

            # For `just plasma-view`. As a plain package, plasma-sdk brings Qt's
            # build hooks along, which hide the QML modules of the system's Plasma.
            (writeShellScriptBin "plasmoidviewer" ''
              exec ${kdePackages.plasma-sdk}/bin/plasmoidviewer "$@"
            '')
          ];

          # Playwright cannot use its own downloaded browsers here: the Chrome it
          # fetches dies on `libglib-2.0.so.0: cannot open shared object file`.
          # So the browsers come from this pin, for the vitest browser project.
          PLAYWRIGHT_BROWSERS_PATH = pkgs.playwright-driver.browsers;
          PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";

          # The locked versions, readable with `nix eval` once the flake moves.
          PLAYWRIGHT_DRIVER_VERSION = pkgs.playwright-driver.version;
          BUN_VERSION = pkgs.bun.version;

          # Those browsers only satisfy the npm playwright of the same version,
          # so the two have to move together. direnv loads .envrc from the repo
          # root, which is what the relative path resolves against.
          shellHook = ''
            pinned=${pkgs.playwright-driver.version}
            manifest=node_modules/playwright/package.json
            if [ -f "$manifest" ]; then
              installed=$(grep -m1 '"version"' "$manifest" | cut -d'"' -f4)
              if [ "$installed" != "$pinned" ]; then
                echo "kairos: playwright $installed does not match the pinned browsers ($pinned)" >&2
                echo "        run: bun add -d -E playwright@$pinned" >&2
              fi
            fi
          '';
        };
      });
    };
}
