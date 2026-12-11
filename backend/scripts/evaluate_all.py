"""
SatQuery AI - Full System Benchmark Evaluation Runner
Evaluates all 4 specialists and outputs structured markdown and JSON performance reports.

Usage:
    python scripts/evaluate_all.py --output-dir ./outputs
"""

import argparse
from pathlib import Path
from ml.common.logging_utils import setup_logger
from ml.evaluation.benchmark import BenchmarkRunner
from ml.evaluation.reports import generate_markdown_report


def main():
    parser = argparse.ArgumentParser(description="Evaluate all SatQuery AI models.")
    parser.add_argument("--output-dir", type=str, default="./outputs", help="Output directory for reports")
    args = parser.parse_args()

    logger = setup_logger(name="satquery.evaluate_all")
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    logger.info("Initializing full benchmark evaluation suite...")
    runner = BenchmarkRunner()

    report_json_path = out_dir / "benchmark_report.json"
    results = runner.run_all(results_output_path=report_json_path)

    report_md = generate_markdown_report(results)
    print("\n" + report_md + "\n")
    logger.info(f"Evaluation report written to {report_json_path.with_suffix('.md')}")


if __name__ == "__main__":
    main()
