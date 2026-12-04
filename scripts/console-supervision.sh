#!/bin/bash

node --import tsx -e "
  (async () => {
    module = (await import('./admin/consoleSupervision.ts'));
    supervision = new module.ConsoleSupervision()
  })();
" -i
